const express = require('express');
const router = express.Router();
const deviceController = require('../controllers/deviceController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

// --- IOT DEVICE APIs (Dành cho thiết bị gọi lên) ---
// Thường dùng API Key, ở đây demo dùng Token hoặc public IP whitelist
router.post('/heartbeat', deviceController.deviceHeartbeat); 

// --- ADMIN / SYSTEM ADMIN APIs ---

// FC-04-01: Đăng ký thiết bị & gán vào xe
router.post('/register', 
    authenticateToken, 
    authorizeRole(['admin', 'system_admin']), 
    deviceController.registerDevice
);

// FC-04-03: Dashboard giám sát (Lấy tất cả)
router.get('/list', 
    authenticateToken, 
    authorizeRole(['admin', 'system_admin', 'inspector']), 
    deviceController.getAllDevices
);

// FC-04-02: Kích hoạt OTA Update
router.post('/ota', 
    authenticateToken, 
    authorizeRole(['system_admin']), 
    deviceController.triggerOTA
);

// FC-04-05: Reset thiết bị
router.post('/:device_id/restart', 
    authenticateToken, 
    authorizeRole(['admin', 'system_admin']), 
    deviceController.restartDevice
);

// --- DRIVER / STAFF APIs ---

// FC-04-04: Báo lỗi thiết bị
router.post('/report-error', 
    authenticateToken, 
    authorizeRole(['driver', 'staff', 'admin']), 
    deviceController.reportDeviceError
);

module.exports = router;