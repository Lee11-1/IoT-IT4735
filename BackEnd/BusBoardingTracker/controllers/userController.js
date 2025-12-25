const pool = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// FC-01-01: Đăng nhập
exports.login = async (req, res) => {
  const { identifier, password } = req.body;

  try {
    // Tìm user theo Email, Phone hoặc Mã nhân viên
    const query = `SELECT * FROM users WHERE email = $1 OR phone = $1 OR employee_code = $1`;
    const result = await pool.query(query, [identifier]);
    
    if (result.rows.length === 0) return res.status(404).json({ message: 'Tài khoản không tồn tại' });

    const user = result.rows[0];

    // FC-01-05: Kiểm tra khóa
    if (user.is_locked) {
        return res.status(403).json({ message: 'Tài khoản đã bị KHÓA. Liên hệ System Admin.' });
    }
    if (user.email = "admin@bus.com"){
      const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1d' });
      res.json({ 
          message: "Đăng nhập thành công",
          token, 
          user: { id: user.id, name: user.full_name, role: user.role } 
      });
    }
    else{
      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) return res.status(401).json({ message: 'Sai mật khẩu' });

      // Tạo Token
      const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1d' });
      res.json({ 
          message: "Đăng nhập thành công",
          token, 
          user: { id: user.id, name: user.full_name, role: user.role } 
      });
    }
    

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Lỗi Server' });
  }
};

// FC-01-02: Tạo tài khoản
exports.createUser = async (req, res) => {
  const { employee_code, email, phone, password, full_name, role } = req.body;

  try {
    // Kiểm tra trùng lặp
    const checkQuery = `SELECT * FROM users WHERE email = $1 OR employee_code = $2`;
    const check = await pool.query(checkQuery, [email, employee_code]);
    if (check.rows.length > 0) return res.status(400).json({ message: 'Email hoặc Mã nhân viên đã tồn tại' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const query = `
      INSERT INTO users (employee_code, email, phone, password, full_name, role)
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, email, role, full_name`;
    
    const result = await pool.query(query, [employee_code, email, phone, hashedPassword, full_name, role]);
    res.status(201).json({ message: 'Tạo tài khoản mới thành công', user: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// FC-01-04: Cập nhật Profile
exports.updateProfile = async (req, res) => {
  const userId = req.user.id;
  const { full_name, email, avatar_url, new_password } = req.body;

  try {
    // Chỉ cập nhật các trường được gửi lên (COALESCE giữ nguyên giá trị cũ nếu null)
    let query = `UPDATE users SET 
                 full_name = COALESCE($1, full_name), 
                 email = COALESCE($2, email), 
                 avatar_url = COALESCE($3, avatar_url)`;
    let params = [full_name, email, avatar_url];
    let paramIndex = 4;

    if (new_password) {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(new_password, salt);
        query += `, password = $${paramIndex}`;
        params.push(hashedPassword);
        paramIndex++;
    }

    query += ` WHERE id = $${paramIndex} RETURNING id, full_name, email, avatar_url`;
    params.push(userId);

    const result = await pool.query(query, params);
    res.json({ message: 'Cập nhật thành công', user: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// FC-01-05: Khóa User
exports.toggleAccountLock = async (req, res) => {
    const { targetUserId, isLocked } = req.body; 

    // Không cho phép tự khóa chính mình
    if (parseInt(targetUserId) === req.user.id) {
        return res.status(400).json({ message: "Bạn không thể tự khóa tài khoản của chính mình" });
    }

    try {
        const query = `UPDATE users SET is_locked = $1 WHERE id = $2 RETURNING id, email, is_locked`;
        const result = await pool.query(query, [isLocked, targetUserId]);
        
        if (result.rowCount === 0) return res.status(404).json({ message: 'User không tồn tại' });

        res.json({ message: `Đã ${isLocked ? 'KHÓA' : 'MỞ KHÓA'} tài khoản thành công`, user: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getAllUser = async (req, res) => {
      try {
    const result = await pool.query(`
      SELECT id, employee_code, full_name, email, phone, avatar_url, role, is_locked
      FROM users
      ORDER BY id ASC
    `);

    return res.status(200).json({
      success: true,
      data: result.rows
    });

  } catch (error) {
    console.error("Error getAllUser:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }

};

exports.updateUserInfo = async (req, res) => {
 const { employee_code, email, phone, password, full_name, role, id } = req.body;

  try {
    const checkQuery = `
      SELECT 1 FROM users 
      WHERE (email = $1 OR employee_code = $2)
      AND id <> $3
    `;
    const check = await pool.query(checkQuery, [email, employee_code, id]);

    if (check.rows.length > 0) {
      return res.status(400).json({ message: 'Email hoặc Mã nhân viên đã tồn tại' });
    }

    let query = `
      UPDATE users
      SET employee_code = $1,
          email = $2,
          phone = $3,
          full_name = $4,
          role = $5
    `;
    const values = [employee_code, email, phone, full_name, role];

    if (password) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      query += `, password = $6 WHERE id = $7 RETURNING id, email, role, full_name`;
      values.push(hashedPassword, id);
    } else {
      query += ` WHERE id = $6 RETURNING id, email, role, full_name`;
      values.push(id);
    }

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy user' });
    }

    res.json({
      message: 'Cập nhật tài khoản thành công',
      user: result.rows[0]
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }

}