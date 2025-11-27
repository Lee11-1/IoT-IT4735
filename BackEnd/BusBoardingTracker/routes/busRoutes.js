const express = require('express');
const router = express.Router();
const busController = require('../controllers/busController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

// --- NHÓM ADMIN/SYSTEM ADMIN (Quản lý) ---
// FC-02-01: Thêm xe bus
router.post('/buses', 
    authenticateToken, 
    authorizeRole(['admin', 'system_admin']), 
    busController.addBus
);

// FC-02-02: Tạo tuyến đường
router.post('/routes', 
    authenticateToken, 
    authorizeRole(['admin', 'system_admin']), 
    busController.createRoute
);

// FC-02-03: Phân công tài xế
router.post('/assignments', 
    authenticateToken, 
    authorizeRole(['admin', 'system_admin']), 
    busController.assignDriver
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
router.post('/incidents', 
    authenticateToken, 
    // Cho phép driver, staff và các cấp quản lý báo cáo
    authorizeRole(['driver', 'staff', 'admin', 'system_admin']), 
    busController.reportIncident
);

module.exports = router;