const jwt = require('jsonwebtoken');

// Middleware xác thực Token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  
  console.log("--- DEBUG AUTH ---");
  console.log("1. Header nhận được:", authHeader);

  // Định dạng chuẩn: "Bearer <TOKEN>"
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.log("-> Lỗi: Không tìm thấy Token sau từ khóa Bearer");
    return res.status(401).json({ message: 'Bạn chưa đăng nhập (Thiếu Token hoặc sai định dạng Bearer)' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
        console.log("-> Lỗi verify JWT:", err.message);
        return res.status(403).json({ message: 'Token không hợp lệ hoặc đã hết hạn' });
    }
    
    console.log("2. User đã giải mã:", user);
    req.user = user; 
    next();
  });
};

// Middleware kiểm tra Quyền (Role)
const authorizeRole = (roles) => {
  return (req, res, next) => {
    console.log(`3. Kiểm tra quyền. User role: '${req.user.role}' vs Yêu cầu: '${roles}'`);
    
    if (!req.user || !roles.includes(req.user.role)) {
      console.log("-> Lỗi: Sai quyền (Role mismatch)");
      return res.status(403).json({ message: 'Bạn không có quyền thực hiện chức năng này' });
    }
    console.log("-> OK: Quyền hợp lệ");
    next();
  };
};

module.exports = { authenticateToken, authorizeRole };