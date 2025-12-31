const pool = require('../config/db');

// Helper: Tìm chuyến xe đang chạy dựa vào IoT Device ID
const findActiveAssignment = async (iotDeviceId) => {
    const query = `
        SELECT 
            a.id AS assignment_id,
            b.id AS bus_id
        FROM buses b
        LEFT JOIN assignments a 
            ON b.id = a.bus_id
            AND a.status = 'in_progress'
        WHERE b.iot_device_id = $1
    `;
    const result = await pool.query(query, [iotDeviceId]);
    return result.rows[0];
};

// FC-03-01, FC-03-02, FC-03-06: Đồng bộ dữ liệu IoT (Lên/Xuống)
// API này nhận 1 mảng events để hỗ trợ cả Realtime và Sync Offline
exports.syncIotData = async (req, res) => {
    const { iot_device_id, events } = req.body;

    if (!iot_device_id || !events || events.length === 0) {
        return res.status(400).json({ message: 'Thiếu iot_device_id hoặc events' });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const busInfo = await findActiveAssignment(iot_device_id);
        if (!busInfo) {
            throw new Error('Không tìm thấy xe hoặc thiết bị IoT không hợp lệ');
        }

        const { bus_id, assignment_id } = busInfo;
        console.log(busInfo);
        const insertQuery = `
            INSERT INTO passenger_logs (
                bus_id,
                assignment_id,
                card_uid,
                event_type,
                timestamp,
                gps_location,
                is_synced
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
        `;

        for (const event of events) {
            if (!event.card_uid || !event.event_type) continue;

            await client.query(insertQuery, [
                bus_id,
                assignment_id || null,
                event.card_uid,
                event.event_type,             // check_in | check_out
                event.timestamp || new Date(),
                event.gps || null,
                true
            ]);
        }

        await client.query('COMMIT');

        res.status(201).json({
            message: `Đã đồng bộ ${events.length} lượt quẹt thẻ`,
            assignment_id
        });

    } catch (err) {
        await client.query('ROLLBACK');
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
        const query = `
            SELECT 
                COUNT(*) FILTER (WHERE event_type = 'check-in')  AS total_check_in,
                COUNT(*) FILTER (WHERE event_type = 'check-out') AS total_check_out,
                COALESCE(
                    COUNT(*) FILTER (WHERE event_type = 'check-in') -
                    COUNT(*) FILTER (WHERE event_type = 'check-out'),
                    0
                ) AS current_passengers
            FROM passenger_logs
            WHERE assignment_id = $1
            AND timestamp >= CURRENT_DATE
            AND timestamp < CURRENT_DATE + INTERVAL '1 day'
        `;

        const query2 = `
            SELECT status FROM buses WHERE id = $1
        `

        const result = await pool.query(query, [assignment_id]);
        const result2 = await pool.query(query2, [assignment_id])
        const row = result.rows[0];
        const status = result2.rows[0].status
        res.json({
            assignment_id: Number(assignment_id),
            current_passengers: Number(row.current_passengers),
            status: String(status),
            detail: {
                total_check_in: Number(row.total_check_in),
                total_check_out: Number(row.total_check_out)
            }
        });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// FC-03-04: Xem lịch sử hành khách (Filter theo ngày, xe)
exports.getPassengerHistory = async (req, res) => {
    const { bus_id, assignment_id, start_date, end_date } = req.query;

    try {
        let query = `
            SELECT 
                pl.*,
                b.license_plate
            FROM passenger_logs pl
            JOIN buses b ON pl.bus_id = b.id
            WHERE 1=1
        `;

        const params = [];
        let idx = 1;

        if (bus_id) {
            query += ` AND pl.bus_id = $${idx++}`;
            params.push(bus_id);
        }

        if (assignment_id) {
            query += ` AND pl.assignment_id = $${idx++}`;
            params.push(assignment_id);
        }

       if (start_date) {
            query += ` AND pl.timestamp >= $${idx++}::date`;
            params.push(start_date);
        }

        if (end_date) {
            query += ` AND pl.timestamp < ($${idx++}::date + INTERVAL '1 day')`;
            params.push(end_date);
        }

        query += ` ORDER BY pl.timestamp DESC LIMIT 200`;

        const result = await pool.query(query, params);
        res.json(result.rows);

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// FC-03-05: Xử lý dữ liệu sai lệch (Điều chỉnh thủ công)
exports.correctData = async (req, res) => {
    const { assignment_id, card_uid, adjustment_type, reason } = req.body;
    // adjustment_type: 'check_in' | 'check_out'

    if (!assignment_id || !adjustment_type) {
        return res.status(400).json({ message: 'Thiếu assignment_id hoặc adjustment_type' });
    }

    try {
        // Lấy bus_id từ assignment
        const assignmentQuery = await pool.query(
            'SELECT bus_id FROM assignments WHERE id = $1',
            [assignment_id]
        );

        if (assignmentQuery.rows.length === 0) {
            return res.status(404).json({ message: 'Chuyến xe không tồn tại' });
        }

        const bus_id = assignmentQuery.rows[0].bus_id;

        const note = {
            reason,
            adjusted_by: req.user.id,
            adjusted_at: new Date()
        };

        const query = `
            INSERT INTO passenger_logs (
                bus_id,
                assignment_id,
                card_uid,
                event_type,
                gps_location,
                is_synced
            )
            VALUES ($1, $2, $3, $4, $5, true)
            RETURNING *
        `;

        const result = await pool.query(query, [
            bus_id,
            assignment_id,
            card_uid || 'MANUAL',
            adjustment_type,      // check_in | check_out
            note
        ]);

        res.json({
            message: 'Đã điều chỉnh dữ liệu hành khách',
            log: result.rows[0]
        });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};