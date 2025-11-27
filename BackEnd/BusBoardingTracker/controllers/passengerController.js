const pool = require('../config/db');

// Helper: Tìm chuyến xe đang chạy dựa vào IoT Device ID
const findActiveAssignment = async (iotDeviceId) => {
    const query = `
        SELECT a.id, b.id as bus_id 
        FROM buses b
        LEFT JOIN assignments a ON b.id = a.bus_id 
             AND a.status = 'in_progress' 
             AND NOW() BETWEEN a.start_time AND a.end_time
        WHERE b.iot_device_id = $1
    `;
    const result = await pool.query(query, [iotDeviceId]);
    return result.rows[0]; // Trả về { id: assignment_id, bus_id: bus_id }
};

// FC-03-01, FC-03-02, FC-03-06: Đồng bộ dữ liệu IoT (Lên/Xuống)
// API này nhận 1 mảng events để hỗ trợ cả Realtime và Sync Offline
exports.syncIotData = async (req, res) => {
    const { iot_device_id, events } = req.body; 
    // events = [{ type: 'boarding', count: 1, timestamp: '...', gps: {...} }, ...]

    if (!events || events.length === 0) {
        return res.status(400).json({ message: 'Không có dữ liệu events' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN'); // Bắt đầu Transaction

        // 1. Xác định xe và chuyến hiện tại
        const busInfo = await findActiveAssignment(iot_device_id);
        
        if (!busInfo) {
            throw new Error('Thiết bị IoT không hợp lệ hoặc không tìm thấy xe tương ứng');
        }

        const busId = busInfo.bus_id;
        const assignmentId = busInfo.id || null; // Có thể null nếu xe đang không trong ca chạy

        // 2. Insert từng event
        const queryText = `
            INSERT INTO passenger_logs (bus_id, assignment_id, event_type, count, timestamp, gps_location, is_synced)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
        `;

        for (const event of events) {
            await client.query(queryText, [
                busId,
                assignmentId,
                event.type, // 'boarding' or 'alighting'
                event.count || 1,
                event.timestamp || new Date(),
                event.gps || null,
                true
            ]);
        }

        await client.query('COMMIT'); // Lưu vào DB
        res.status(201).json({ message: `Đã đồng bộ ${events.length} sự kiện`, assignment_id: assignmentId });

    } catch (err) {
        await client.query('ROLLBACK'); // Hoàn tác nếu lỗi
        console.error(err);
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
};

// FC-03-03: Xem số lượng khách hiện tại trên xe
exports.getCurrentPassengerCount = async (req, res) => {
    const { assignment_id } = req.params;

    try {
        // Công thức: Tổng Lên - Tổng Xuống + Tổng Điều Chỉnh
        const query = `
            SELECT 
                SUM(CASE WHEN event_type = 'boarding' THEN count ELSE 0 END) as total_in,
                SUM(CASE WHEN event_type = 'alighting' THEN count ELSE 0 END) as total_out,
                SUM(CASE WHEN event_type = 'correction' THEN count ELSE 0 END) as correction
            FROM passenger_logs
            WHERE assignment_id = $1
        `;
        
        const result = await pool.query(query, [assignment_id]);
        const data = result.rows[0];
        
        const currentLoad = (parseInt(data.total_in) || 0) - (parseInt(data.total_out) || 0) + (parseInt(data.correction) || 0);

        res.json({ 
            assignment_id,
            current_load: currentLoad < 0 ? 0 : currentLoad, // Không được âm
            details: data 
        });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// FC-03-04: Xem lịch sử hành khách (Filter theo ngày, xe)
exports.getPassengerHistory = async (req, res) => {
    const { bus_id, start_date, end_date } = req.query;

    try {
        let query = `
            SELECT pl.*, b.license_plate 
            FROM passenger_logs pl
            JOIN buses b ON pl.bus_id = b.id
            WHERE 1=1
        `;
        let params = [];
        let paramIndex = 1;

        if (bus_id) {
            query += ` AND pl.bus_id = $${paramIndex++}`;
            params.push(bus_id);
        }
        if (start_date) {
            query += ` AND pl.timestamp >= $${paramIndex++}`;
            params.push(start_date);
        }
        if (end_date) {
            query += ` AND pl.timestamp <= $${paramIndex++}`;
            params.push(end_date);
        }

        query += ` ORDER BY pl.timestamp DESC LIMIT 100`; // Limit để tránh quá tải

        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// FC-03-05: Xử lý dữ liệu sai lệch (Điều chỉnh thủ công)
exports.correctData = async (req, res) => {
    const { assignment_id, adjustment_value, reason } = req.body;
    // adjustment_value: +5 (thêm 5 người), -3 (bớt 3 người)

    try {
        // Lấy bus_id từ assignment
        const busQuery = await pool.query('SELECT bus_id FROM assignments WHERE id = $1', [assignment_id]);
        if (busQuery.rows.length === 0) return res.status(404).json({ message: 'Chuyến xe không tồn tại' });
        
        const busId = busQuery.rows[0].bus_id;

        const query = `
            INSERT INTO passenger_logs (bus_id, assignment_id, event_type, count, gps_location)
            VALUES ($1, $2, 'correction', $3, $4)
            RETURNING *
        `;
        
        // Lưu reason vào cột gps_location (dùng tạm jsonb để lưu note) hoặc tạo cột note riêng
        const note = JSON.stringify({ reason: reason, adjusted_by: req.user.id });

        const result = await pool.query(query, [busId, assignment_id, adjustment_value, note]);
        res.json({ message: 'Đã điều chỉnh số liệu', log: result.rows[0] });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};