const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

// Public Route
router.post('/login', userController.login); // FC-01-01

// Protected Routes (Cần đăng nhập)
// FC-01-04: Cập nhật thông tin (Ai cũng làm được cho chính mình)
router.put('/profile', authenticateToken, userController.updateProfile);

// Admin Routes (Chỉ Admin/System Admin)
// FC-01-02 & FC-01-03: Tạo user mới với role cụ thể
router.post('/create', 
    authenticateToken, 
    authorizeRole(['admin', 'system_admin']), 
    userController.createUser
);

// System Admin Routes (Quyền cao nhất)
// FC-01-05: Khóa tài khoản
router.post('/lock-user', 
    authenticateToken, 
    authorizeRole(['system_admin']), 
    userController.toggleAccountLock
);

router.get('/',
    authenticateToken, 
    authorizeRole(['system_admin', 'passenger']), 
    userController.getAllUser
);
router.post('/update', 
    authenticateToken, 
    authorizeRole(['admin', 'system_admin']), 
    userController.updateUserInfo
);
module.exports = router;