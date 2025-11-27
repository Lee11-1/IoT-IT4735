const pool = require('../config/db');

// FC-02-01: Thêm xe bus (Admin/System Admin)
exports.addBus = async (req, res) => {
    const { license_plate, iot_device_id, capacity } = req.body;
    try {
        const query = `
            INSERT INTO buses (license_plate, iot_device_id, capacity)
            VALUES ($1, $2, $3) RETURNING *`;
        const result = await pool.query(query, [license_plate, iot_device_id, capacity]);
        res.status(201).json({ message: 'Thêm xe thành công', bus: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// FC-02-02: Quản lý tuyến đường (Admin/System Admin)
exports.createRoute = async (req, res) => {
    const { route_name, start_point, end_point, estimated_duration, stops } = req.body;
    try {
        // stops nên là một mảng JSON, ví dụ: ["Trạm A", "Trạm B", "Trạm C"]
        const query = `
            INSERT INTO routes (route_name, start_point, end_point, estimated_duration, stops)
            VALUES ($1, $2, $3, $4, $5) RETURNING *`;
        const result = await pool.query(query, [route_name, start_point, end_point, estimated_duration, JSON.stringify(stops)]);
        res.status(201).json({ message: 'Tạo tuyến đường thành công', route: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// FC-02-03: Gán tài xế cho xe (Admin/System Admin)
exports.assignDriver = async (req, res) => {
    const { driver_id, bus_id, route_id, start_time, end_time } = req.body;
    try {
        // Kiểm tra xem xe hoặc tài xế có đang bận trong khung giờ đó không (Logic nâng cao - có thể làm sau)
        // Ở đây làm logic cơ bản: Insert phân công
        const query = `
            INSERT INTO assignments (driver_id, bus_id, route_id, start_time, end_time)
            VALUES ($1, $2, $3, $4, $5) RETURNING *`;
        const result = await pool.query(query, [driver_id, bus_id, route_id, start_time, end_time]);
        res.status(201).json({ message: 'Phân công thành công', assignment: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// FC-02-04: Xem thông tin phiên chạy (Dành cho Tài xế - Driver)
exports.getMySessions = async (req, res) => {
    const driverId = req.user.id; // Lấy từ Token
    try {
        // Join 3 bảng để lấy đầy đủ thông tin: Phân công + Xe + Tuyến đường
        const query = `
            SELECT 
                a.id as assignment_id, a.start_time, a.end_time, a.status,
                b.license_plate, b.iot_device_id, b.capacity,
                r.route_name, r.stops
            FROM assignments a
            JOIN buses b ON a.bus_id = b.id
            JOIN routes r ON a.route_id = r.id
            WHERE a.driver_id = $1
            ORDER BY a.start_time DESC`;
        
        const result = await pool.query(query, [driverId]);
        res.json({ sessions: result.rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// FC-02-05: Báo cáo sự cố (Driver / Staff)
exports.reportIncident = async (req, res) => {
    const userId = req.user.id;
    const { assignment_id, type, description, severity } = req.body;

    try {
        const query = `
            INSERT INTO incidents (assignment_id, reported_by, type, description, severity)
            VALUES ($1, $2, $3, $4, $5) RETURNING *`;
        
        const result = await pool.query(query, [assignment_id, userId, type, description, severity]);
        res.status(201).json({ message: 'Đã báo cáo sự cố', incident: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};