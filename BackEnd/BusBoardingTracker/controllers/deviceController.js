const pool = require('../config/db');

// FC-04-01: Đăng ký thiết bị mới & Gán vào xe
exports.registerDevice = async (req, res) => {
    const { hardware_id, name, type, bus_id, config } = req.body;
    
    try {
        // Kiểm tra xem bus_id có tồn tại không nếu được gửi lên
        if (bus_id) {
            const busCheck = await pool.query('SELECT id FROM buses WHERE id = $1', [bus_id]);
            if (busCheck.rows.length === 0) return res.status(404).json({ message: 'Xe bus không tồn tại' });
        }

        const query = `
            INSERT INTO devices (hardware_id, name, type, bus_id, config)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (hardware_id) 
            DO UPDATE SET 
                name = EXCLUDED.name, 
                type = EXCLUDED.type, 
                bus_id = EXCLUDED.bus_id,
                config = EXCLUDED.config
            RETURNING *;
        `;
        
        const result = await pool.query(query, [hardware_id, name, type, bus_id, config || {}]);
        res.status(201).json({ message: 'Đăng ký/Cập nhật thiết bị thành công', device: result.rows[0] });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// FC-04-02: Cập nhật Firmware từ xa (OTA)
exports.triggerOTA = async (req, res) => {
    const { device_id, target_version, firmware_url } = req.body;

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Lấy thông tin thiết bị
        const deviceRes = await client.query('SELECT * FROM devices WHERE id = $1', [device_id]);
        if (deviceRes.rows.length === 0) throw new Error('Thiết bị không tồn tại');
        const device = deviceRes.rows[0];

        // 2. Log lịch sử OTA
        await client.query(`
            INSERT INTO firmware_logs (device_id, version_from, version_to, status)
            VALUES ($1, $2, $3, 'pending')
        `, [device_id, device.firmware_version, target_version]);

        // 3. Cập nhật trạng thái thiết bị sang 'updating'
        await client.query(`UPDATE devices SET status = 'updating' WHERE id = $1`, [device_id]);

        // Giả lập gửi lệnh xuống MQTT/Socket tới thiết bị tại đây...
        // console.log(`Sending OTA command to ${device.hardware_id} URL: ${firmware_url}`);

        await client.query('COMMIT');
        
        res.json({ message: `Đã gửi lệnh OTA xuống thiết bị ${device.hardware_id}`, target: target_version });

    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
};

// FC-04-03: Giám sát trạng thái (Heartbeat từ thiết bị gọi lên)
exports.deviceHeartbeat = async (req, res) => {
    const { hardware_id, status, metrics } = req.body; 
    // metrics: { cpu_temp: 45, ram_usage: 60, signal: -80 }

    try {
        const query = `
            UPDATE devices 
            SET status = $1, last_ping = NOW(), config = config || $2::jsonb
            WHERE hardware_id = $3
            RETURNING id, status, last_ping
        `;
        
        // Lưu metrics mới nhất vào config (hoặc tạo bảng log riêng nếu cần lịch sử chi tiết)
        const metricsJson = JSON.stringify({ last_metrics: metrics });

        const result = await pool.query(query, [status || 'online', metricsJson, hardware_id]);

        if (result.rowCount === 0) return res.status(404).json({ message: 'Thiết bị chưa được đăng ký' });

        res.json({ message: 'Pong', server_time: new Date() });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// FC-04-03 (View): Lấy danh sách thiết bị Dashboard
exports.getAllDevices = async (req, res) => {
    try {
        // Lấy danh sách và tính toán trạng thái Online/Offline dựa trên last_ping
        // Nếu quá 5 phút không ping -> coi là Offline
        const query = `
            SELECT d.*, b.license_plate,
            CASE 
                WHEN d.status = 'updating' THEN 'updating'
                WHEN d.last_ping > NOW() - INTERVAL '5 minutes' THEN 'online'
                ELSE 'offline'
            END as calculated_status
            FROM devices d
            LEFT JOIN buses b ON d.bus_id = b.id
            ORDER BY d.id DESC
        `;
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// FC-04-04: Báo lỗi thiết bị (Wrapper cho Incidents)
exports.reportDeviceError = async (req, res) => {
    const userId = req.user.id;
    const { device_id, description } = req.body;

    try {
        // Lấy bus_id từ device
        const devRes = await pool.query('SELECT bus_id, hardware_id FROM devices WHERE id = $1', [device_id]);
        if (devRes.rows.length === 0) return res.status(404).json({ message: 'Thiết bị không tồn tại' });
        
        const busId = devRes.rows[0].bus_id;

        // Tìm assignment đang chạy (nếu có) để gắn incident
        const assignRes = await pool.query(`
            SELECT id FROM assignments 
            WHERE bus_id = $1 AND status = 'in_progress'
            LIMIT 1
        `, [busId]);
        
        const assignmentId = assignRes.rows.length > 0 ? assignRes.rows[0].id : null;

        // Insert vào bảng incidents (tái sử dụng bảng cũ)
        const query = `
            INSERT INTO incidents (assignment_id, reported_by, type, description, severity, status)
            VALUES ($1, $2, 'device_error', $3, 'high', 'open')
            RETURNING *
        `;
        
        const descDetail = `[Device: ${devRes.rows[0].hardware_id}] ${description}`;
        const result = await pool.query(query, [assignmentId, userId, descDetail]);

        // Cập nhật trạng thái device sang error
        await pool.query("UPDATE devices SET status = 'error' WHERE id = $1", [device_id]);

        res.json({ message: 'Đã báo lỗi thiết bị', incident: result.rows[0] });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// FC-04-05: Reset thiết bị từ xa
exports.restartDevice = async (req, res) => {
    const { device_id } = req.params;

    try {
        // Logic thực tế: Gửi lệnh MQTT xuống topic 'device/{hardware_id}/cmd' với payload 'restart'
        
        // Logic giả lập Database:
        const result = await pool.query(
            "UPDATE devices SET status = 'maintenance' WHERE id = $1 RETURNING hardware_id", 
            [device_id]
        );

        if (result.rowCount === 0) return res.status(404).json({ message: 'Thiết bị không tồn tại' });

        res.json({ 
            message: `Đã gửi lệnh khởi động lại tới ${result.rows[0].hardware_id}`,
            status: 'pending_restart'
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};