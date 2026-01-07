const express = require('express');
const router = express.Router();
const busController = require('../controllers/busController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

// --- NHÓM ADMIN/SYSTEM ADMIN (Quản lý) ---
// FC-02-01: Thêm xe bus
// Thêm xe
router.post('/buses',
  authenticateToken,
  authorizeRole(['admin', 'system_admin']),
  busController.addBus
);

// Lấy danh sách xe
router.get('/buses',
  authenticateToken,
  authorizeRole(['admin', 'system_admin', 'passenger', 'driver']),
  busController.getAllBuses
);

// Lấy chi tiết 1 xe
router.get('/buses/:id',
  authenticateToken,
  authorizeRole(['admin', 'system_admin']),
  busController.getBusById
);

// Cập nhật xe
router.put('/buses/:id',
  authenticateToken,
  authorizeRole(['admin', 'system_admin']),
  busController.updateBus
);

// Xóa xe
router.delete('/buses/:id',
  authenticateToken,
  authorizeRole(['system_admin']),
  busController.deleteBus
);


// FC-02-02: Tạo tuyến đường
// Tạo tuyến
router.post('/routes',
  authenticateToken,
  authorizeRole(['admin', 'system_admin']),
  busController.createRoute
);

// Lấy danh sách tuyến
router.get('/routes',
  authenticateToken,
  authorizeRole(['admin', 'system_admin', 'driver', 'passenger']),
  busController.getAllRoutes
);

// Lấy chi tiết tuyến
router.get('/routes/:id',
  authenticateToken,
  authorizeRole(['admin', 'system_admin', 'driver']),
  busController.getRouteById
);

// Cập nhật tuyến
router.put('/routes/:id',
  authenticateToken,
  authorizeRole(['admin', 'system_admin']),
  busController.updateRoute
);

// Xóa tuyến
router.delete('/routes/:id',
  authenticateToken,
  authorizeRole(['system_admin']),
  busController.deleteRoute
);


// FC-02-03: Phân công tài xế
// Phân công tài xế
router.post('/assignments',
  authenticateToken,
  authorizeRole(['admin', 'system_admin']),
  busController.assignDriver
);

// Danh sách phân công
router.get('/assignments',
  authenticateToken,
  authorizeRole(['admin', 'system_admin', 'passenger']),
  busController.getAllAssignments
);

// Chi tiết phân công
router.get('/assignments/:id',
  authenticateToken,
  authorizeRole(['admin', 'system_admin']),
  busController.getAssignmentById
);

// Cập nhật phân công
router.put('/assignments/:id',
  authenticateToken,
  authorizeRole(['admin', 'system_admin']),
  busController.updateAssignment
);

// Hủy phân công
router.delete('/assignments/:id',
  authenticateToken,
  authorizeRole(['system_admin']),
  busController.deleteAssignment
);


// --- NHÓM TÀI XẾ (Driver) ---
// FC-02-04: Tài xế xem lịch chạy của mình
router.get('/my-sessions', 
    authenticateToken, 
    authorizeRole(['driver', 'admin', 'system_admin']), // Admin cũng có thể xem nếu cần debug
    busController.getMySessions
);

// --- NHÓM CHUNG (Driver, Staff, Admin) ---
// FC-02-05: Báo cáo sự cố
// Báo cáo sự cố
router.post('/incidents',
  authenticateToken,
  authorizeRole(['driver', 'staff', 'admin', 'system_admin']),
  busController.reportIncident
);

// Danh sách sự cố
router.get('/incidents',
  authenticateToken,
  authorizeRole(['admin', 'system_admin','driver']),
  busController.getAllIncidents
);

// Chi tiết sự cố
router.get('/incidents/:id',
  authenticateToken,
  authorizeRole(['admin', 'system_admin']),
  busController.getIncidentById
);

// Cập nhật xử lý sự cố
router.put('/incidents/:id',
  authenticateToken,
  authorizeRole(['admin', 'system_admin']),
  busController.updateIncident
);

// Xóa sự cố
router.delete('/incidents/:id',
  authenticateToken,
  authorizeRole(['system_admin']),
  busController.deleteIncident
);


module.exports = router;