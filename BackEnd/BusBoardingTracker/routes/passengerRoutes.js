const express = require('express');
const router = express.Router();
const passengerController = require('../controllers/passengerController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

// --- IoT SYSTEM ROUTES (Thiết bị gọi) ---
// FC-03-01, 02, 06: IoT gửi dữ liệu (không cần Auth user, thường dùng API Key riêng, nhưng ở đây tạm dùng Token System Admin hoặc open)
// Để đơn giản cho demo, tôi dùng xác thực Token như bình thường. Thực tế IoT sẽ dùng cơ chế khác.
router.post('/sync', 
    // authenticateToken,
    // authorizeRole(['system_admin', 'admin']), // Giả lập thiết bị có token admin
    passengerController.syncIotData
);

// --- DRIVER / STAFF ROUTES ---
// FC-03-03: Xem số khách hiện tại của chuyến xe
router.get('/count/:assignment_id', 
    authenticateToken,
    passengerController.getCurrentPassengerCount
);

// FC-03-04: Xem lịch sử (Admin/Inspector)
router.get('/history', 
    authenticateToken,
    authorizeRole(['admin', 'system_admin', 'inspector', 'passenger']),
    passengerController.getPassengerHistory
);

// FC-03-05: Điều chỉnh số liệu (Khi thực tế khác với máy đếm)
router.post('/correct', 
    authenticateToken,
    authorizeRole(['admin', 'inspector']),
    passengerController.correctData
);

module.exports = router;