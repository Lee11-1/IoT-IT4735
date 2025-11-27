CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- BƯỚC 2: Thêm tài khoản System Admin
INSERT INTO users (employee_code, email, phone, password, full_name, role, is_locked)
VALUES (
    'SA-SQL-001',                       -- Mã nhân viên
    'admin.sql@system.com',             -- Email đăng nhập
    '0909000999',                       -- Số điện thoại (tùy chọn)
    crypt('admin123', gen_salt('bf')),  -- Mật khẩu là 'admin123' được mã hóa
    'System Admin (From SQL)',          -- Tên hiển thị
    'system_admin',                     -- QUYỀN CAO NHẤT
    FALSE                               -- Không bị khóa
);

-- BƯỚC 3: Kiểm tra lại xem đã tạo chưa
SELECT id, email, role, password FROM users WHERE email = 'admin.sql@system.com';