-- --- BẮT ĐẦU: LÀM SẠCH DỮ LIỆU CŨ (CẨN THẬN KHI CHẠY TRÊN PROD) ---
TRUNCATE TABLE firmware_logs, passenger_logs, incidents, devices, assignments, routes, buses, users RESTART IDENTITY CASCADE;

-- Đảm bảo Extension mã hóa mật khẩu đã được bật
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- --- 1. TẠO NGƯỜI DÙNG (USERS) ---
-- Mật khẩu mặc định cho tất cả là: '123456'
INSERT INTO users (employee_code, email, phone, password, full_name, role, is_locked) VALUES
-- System Admin
('SA001', 'admin@system.com', '0901111111', crypt('123456', gen_salt('bf')), 'Super Admin', 'system_admin', false),
-- Quản lý (Admin)
('AD001', 'manager@bus.com', '0902222222', crypt('123456', gen_salt('bf')), 'Nguyen Van Quan Ly', 'admin', false),
-- Tài xế 1 (Driver)
('DR001', 'driver1@bus.com', '0903333333', crypt('123456', gen_salt('bf')), 'Tran Van Tai Xe', 'driver', false),
-- Tài xế 2 (Driver)
('DR002', 'driver2@bus.com', '0904444444', crypt('123456', gen_salt('bf')), 'Le Van Xe', 'driver', false),
-- Nhân viên (Staff)
('ST001', 'staff@bus.com', '0905555555', crypt('123456', gen_salt('bf')), 'Pham Thi Nhan Vien', 'staff', false),
-- Thanh tra (Inspector)
('IN001', 'inspector@bus.com', '0906666666', crypt('123456', gen_salt('bf')), 'Hoang Thanh Tra', 'inspector', false);


-- --- 2. TẠO XE BUS (BUSES) ---
INSERT INTO buses (license_plate, iot_device_id, capacity, status) VALUES
('29B-123.45', 'IOT-BUS-01', 45, 'active'), -- Xe 1
('29B-678.90', 'IOT-BUS-02', 50, 'active'), -- Xe 2
('29B-999.99', 'IOT-BUS-03', 40, 'maintenance'); -- Xe 3 (Đang bảo trì)


-- --- 3. TẠO TUYẾN ĐƯỜNG (ROUTES) ---
INSERT INTO routes (route_name, start_point, end_point, estimated_duration, stops) VALUES
('Tuyen 01: Hoan Kiem - Long Bien', 'Ben xe Hoan Kiem', 'Ben xe Long Bien', 45, '["Trang Tien", "Nha Hat Lon", "Tran Nhat Duat", "Cau Long Bien"]'),
('Tuyen 02: My Dinh - Giap Bat', 'BX My Dinh', 'BX Giap Bat', 60, '["Cau Giay", "Kim Ma", "Nguyen Thai Hoc", "Le Duan"]');


-- --- 4. PHÂN CÔNG TÀI XẾ (ASSIGNMENTS) ---
INSERT INTO assignments (driver_id, bus_id, route_id, start_time, end_time, status) VALUES
-- Ca 1: Đã hoàn thành ngày hôm qua (Tài xế 1, Xe 1, Tuyến 1)
((SELECT id FROM users WHERE email='driver1@bus.com'), 1, 1, NOW() - INTERVAL '1 day' - INTERVAL '2 hours', NOW() - INTERVAL '1 day', 'completed'),

-- Ca 2: ĐANG CHẠY (Quan trọng để test Realtime) (Tài xế 1, Xe 2, Tuyến 2)
((SELECT id FROM users WHERE email='driver1@bus.com'), 2, 2, NOW() - INTERVAL '30 minutes', NOW() + INTERVAL '30 minutes', 'in_progress'),

-- Ca 3: Sắp chạy ngày mai (Tài xế 2, Xe 1, Tuyến 1)
((SELECT id FROM users WHERE email='driver2@bus.com'), 1, 1, NOW() + INTERVAL '1 day', NOW() + INTERVAL '1 day' + INTERVAL '2 hours', 'scheduled');


-- --- 5. THIẾT BỊ IOT (DEVICES) ---
INSERT INTO devices (hardware_id, name, type, bus_id, firmware_version, status, config) VALUES
-- Thiết bị trên xe 1
('GW-001', 'Gateway Xe 01', 'gateway', 1, '1.0.5', 'online', '{"ip": "192.168.1.10"}'),
('CAM-001', 'Cam Cua Truoc Xe 01', 'camera_ai', 1, '2.1.0', 'online', '{"resolution": "1080p"}'),
-- Thiết bị trên xe 2
('GW-002', 'Gateway Xe 02', 'gateway', 2, '1.0.5', 'online', '{"ip": "192.168.1.11"}'),
('CNT-002', 'Dem Nguoi Xe 02', 'counter_sensor', 2, '3.0.1', 'online', '{"sensitivity": "high"}'),
-- Thiết bị chưa gắn xe (Kho)
('GPS-NEW', 'GPS Tracker Kho', 'gps_tracker', NULL, '1.0.0', 'offline', '{}');


-- --- 6. LỊCH SỬ FIRMWARE (FIRMWARE LOGS) ---
INSERT INTO firmware_logs (device_id, version_from, version_to, status, updated_at) VALUES
((SELECT id FROM devices WHERE hardware_id='GW-001'), '1.0.0', '1.0.5', 'success', NOW() - INTERVAL '5 days');


-- --- 7. SỰ CỐ (INCIDENTS) ---
INSERT INTO incidents (assignment_id, reported_by, type, description, severity, status) VALUES
-- Sự cố quá khứ
(1, (SELECT id FROM users WHERE email='driver1@bus.com'), 'iot_error', 'Mat tin hieu GPS trong 5 phut', 'medium', 'resolved'),
-- Sự cố đang mở (cho ca đang chạy - ID 2)
(2, (SELECT id FROM users WHERE email='driver1@bus.com'), 'camera_fail', 'Camera cua sau bi mo', 'low', 'open');


-- --- 8. DỮ LIỆU HÀNH KHÁCH (PASSENGER LOGS) ---
-- Dữ liệu cho ca ĐANG CHẠY (Assignment ID 2) để test API /count/2
INSERT INTO passenger_logs (bus_id, assignment_id, event_type, count, timestamp, gps_location) VALUES
-- Lên 3 người tại bến
(2, 2, 'boarding', 3, NOW() - INTERVAL '25 minutes', '{"lat": 21.028, "lng": 105.85}'),
-- Lên thêm 2 người
(2, 2, 'boarding', 2, NOW() - INTERVAL '20 minutes', '{"lat": 21.029, "lng": 105.86}'),
-- Xuống 1 người
(2, 2, 'alighting', 1, NOW() - INTERVAL '10 minutes', '{"lat": 21.030, "lng": 105.87}');
-- -> Kết quả mong đợi: Hiện tại trên xe 2 (Ca 2) đang có: 3 + 2 - 1 = 4 người.