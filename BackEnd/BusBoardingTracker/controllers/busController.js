const pool = require('../config/db');

//
// ==================================================
// BUS (Quản lý Xe)
// ==================================================
//

exports.addBus = async (req, res) => {
  const { license_plate, iot_device_id, capacity } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO buses (license_plate, iot_device_id, capacity)
       VALUES ($1, $2, $3) RETURNING *`,
      [license_plate, iot_device_id, capacity]
    );
    res.status(201).json({ bus: result.rows[0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getAllBuses = async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM buses ORDER BY created_at DESC`
    );
    res.json({ buses: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getBusById = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM buses WHERE id=$1`,
      [req.params.id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Bus không tồn tại' });
    res.json({ bus: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateBus = async (req, res) => {
  const { license_plate, iot_device_id, capacity, status } = req.body;
  try {
    const result = await pool.query(
      `UPDATE buses
       SET license_plate=$1,
           iot_device_id=$2,
           capacity=$3,
           status=$4
       WHERE id=$5 RETURNING *`,
      [license_plate, iot_device_id, capacity, status, req.params.id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Bus không tồn tại' });
    res.json({ bus: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteBus = async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM buses WHERE id=$1 RETURNING *`,
      [req.params.id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Bus không tồn tại' });
    res.json({ message: 'Đã xóa xe' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


//
// ==================================================
// ROUTES (Quản lý Tuyến đường)
// ==================================================
//

exports.createRoute = async (req, res) => {
  const { route_name, start_point, end_point, estimated_duration, stops } = req.body;
  try {
    // SỬA: Thêm "|| []" để nếu stops bị null/undefined thì mặc định là mảng rỗng, không bị lỗi server
    const stopsJson = JSON.stringify(stops || []);

    const result = await pool.query(
      `INSERT INTO routes
       (route_name, start_point, end_point, estimated_duration, stops)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [route_name, start_point, end_point, estimated_duration, stopsJson]
    );
    res.status(201).json({ route: result.rows[0] });
  } catch (err) {
    console.error("Lỗi Create Route:", err.message);
    res.status(500).json({ error: err.message });
  }
};

exports.getAllRoutes = async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM routes ORDER BY created_at DESC`
    );
    const routes = result.rows.map(route => ({
      ...route,
      stops: Array.isArray(route.stops)
        ? route.stops.map(stop => stop.name)
        : []
    }));

    res.json({ routes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getRouteById = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM routes WHERE id=$1`,
      [req.params.id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Tuyến không tồn tại' });
    res.json({ route: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateRoute = async (req, res) => {
  const { route_name, start_point, end_point, estimated_duration, stops } = req.body;
  try {
    // SỬA: Thêm "|| []" để an toàn
    const stopsJson = JSON.stringify(stops || []);

    const result = await pool.query(
      `UPDATE routes
       SET route_name=$1,
           start_point=$2,
           end_point=$3,
           estimated_duration=$4,
           stops=$5
       WHERE id=$6 RETURNING *`,
      [route_name, start_point, end_point, estimated_duration, stopsJson, req.params.id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Tuyến không tồn tại' });
    res.json({ route: result.rows[0] });
  } catch (err) {
    console.error("Lỗi Update Route:", err.message);
    res.status(500).json({ error: err.message });
  }
};

exports.deleteRoute = async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM routes WHERE id=$1 RETURNING *`,
      [req.params.id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Tuyến không tồn tại' });
    res.json({ message: 'Đã xóa tuyến' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


//
// ==================================================
// ASSIGNMENTS (Phân công Tài xế)
// ==================================================
//

exports.assignDriver = async (req, res) => {
  const { driver_id, bus_id, route_id, start_time, end_time } = req.body;

  try {
    // 1. Kiểm tra user có phải driver không
    const driver = await pool.query(
      `SELECT id FROM users WHERE id=$1 AND role='driver'`,
      [driver_id]
    );
    if (!driver.rows.length)
      return res.status(400).json({ error: 'User ID này không phải là tài xế' });

    // 2. Kiểm tra trùng lịch (Logic nâng cao sử dụng tstzrange)
    const conflict = await pool.query(
      `SELECT 1 FROM assignments
       WHERE (driver_id=$1 OR bus_id=$2)
         AND tstzrange(start_time, end_time) && tstzrange($3, $4)`,
      [driver_id, bus_id, start_time, end_time]
    );
    
    if (conflict.rows.length)
      return res.status(409).json({ error: 'Tài xế hoặc Xe đã có lịch trong khoảng thời gian này' });

    // 3. Tạo phân công
    const result = await pool.query(
      `INSERT INTO assignments
       (driver_id, bus_id, route_id, start_time, end_time)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [driver_id, bus_id, route_id, start_time, end_time]
    );
    res.status(201).json({ assignment: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAllAssignments = async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.*,
              u.full_name AS driver_name,
              b.license_plate,
              r.route_name
       FROM assignments a
       JOIN users u ON u.id = a.driver_id
       JOIN buses b ON b.id = a.bus_id
       JOIN routes r ON r.id = a.route_id
       ORDER BY a.start_time DESC`
    );
    res.json({ assignments: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAssignmentById = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.*,
              u.full_name AS driver_name,
              b.license_plate,
              r.route_name
       FROM assignments a
       JOIN users u ON u.id = a.driver_id
       JOIN buses b ON b.id = a.bus_id
       JOIN routes r ON r.id = a.route_id
       WHERE a.id = $1`,
      [req.params.id]
    );
    
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Phân công không tồn tại' });
    }
    res.json({ assignment: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateAssignment = async (req, res) => {
  const { start_time, end_time, status } = req.body;
  try {
    const result = await pool.query(
      `UPDATE assignments
       SET start_time=$1,
           end_time=$2,
           status=$3
       WHERE id=$4 RETURNING *`,
      [start_time, end_time, status, req.params.id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Phân công không tồn tại' });
    res.json({ assignment: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteAssignment = async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM assignments WHERE id=$1 RETURNING *`,
      [req.params.id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Phân công không tồn tại' });
    res.json({ message: 'Đã hủy phân công' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


//
// ==================================================
// DRIVER (Dành cho Tài xế)
// ==================================================
//

exports.getMySessions = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.id AS assignment_id,
              a.start_time, a.end_time, a.status,
              b.license_plate,
              b.iot_device_id,
              r.route_name, r.stops
       FROM assignments a
       JOIN buses b ON b.id = a.bus_id
       JOIN routes r ON r.id = a.route_id
       WHERE a.driver_id = $1
       ORDER BY a.start_time DESC`,
      [req.user.id]
    );
    res.json({ sessions: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


//
// ==================================================
// INCIDENTS (Sự cố)
// ==================================================
//

exports.reportIncident = async (req, res) => {
  const { assignment_id, type, description, severity } = req.body;
  
  if (!['low', 'medium', 'high'].includes(severity))
    return res.status(400).json({ error: 'Severity không hợp lệ (low, medium, high)' });

  try {
    const result = await pool.query(
      `INSERT INTO incidents
       (assignment_id, reported_by, type, description, severity)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [assignment_id, req.user.id, type, description, severity]
    );
    res.status(201).json({ incident: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAllIncidents = async (req, res) => {
  try {
    if(req.user.role === "driver"){
      const result = await pool.query(
          `SELECT i.*, u.full_name AS reporter
          FROM incidents i
          JOIN users u ON u.id = i.reported_by
          WHERE u.id = $1
          ORDER BY i.created_at DESC`,
          [req.user.id]
        );
      res.json({ incidents: result.rows });
    }
    else{
      const result = await pool.query(
          `SELECT i.*, u.full_name AS reporter
          FROM incidents i
          JOIN users u ON u.id = i.reported_by
          ORDER BY i.created_at DESC`
        );
      res.json({ incidents: result.rows });
    }
   
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getIncidentById = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT i.*, u.full_name AS reporter
       FROM incidents i
       JOIN users u ON u.id = i.reported_by
       WHERE i.id = $1`,
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: 'Sự cố không tồn tại' });
    }
    res.json({ incident: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateIncident = async (req, res) => {
  const { status } = req.body;
  try {
    const result = await pool.query(
      `UPDATE incidents
       SET status=$1
       WHERE id=$2 RETURNING *`,
      [status, req.params.id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Sự cố không tồn tại' });
    res.json({ incident: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteIncident = async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM incidents WHERE id=$1 RETURNING *`,
      [req.params.id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Sự cố không tồn tại' });
    res.json({ message: 'Đã xóa sự cố' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};