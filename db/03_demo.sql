-- =====================================================
-- BƯỚC 0: RESET DỮ LIỆU (CHỈ CHẠY TRÊN DEV / TEST)
-- =====================================================
TRUNCATE TABLE
    firmware_logs,
    passenger_logs,
    incidents,
    assignments,
    devices,
    routes,
    buses,
    rfid_cards,
    users
RESTART IDENTITY CASCADE;

-- =====================================================
-- BƯỚC 1: USERS (Admin – Driver – Passenger)
-- =====================================================
INSERT INTO users (full_name, email, phone, password, role, wallet_balance, employee_code) VALUES
-- Admin
('Nguyen Quan Tri', 'admin@bus.com', '0900000001', 'hash_pass_123', 'system_admin', 0, 'ADM001'),

-- Drivers
('Tran Van Tai', 'tai.driver@bus.com', '0911111111', 'hash_pass_123', 'driver', 0, 'DRV001'),
('Le Van Xe',   'xe.driver@bus.com',  '0911111112', 'hash_pass_123', 'driver', 0, 'DRV002'),

-- Passengers
('Pham Thi Khach', 'khach1@gmail.com', '0988888801', NULL, 'passenger', 50000,  NULL),
('Hoang Van Di',   'khach2@gmail.com', '0988888802', NULL, 'passenger', 100000, NULL),
('Nguyen Thi Vui', 'khach3@gmail.com', '0988888803', NULL, 'passenger', 20000,  NULL),
('Doan Van Hoc',   'student@gmail.com','0988888804', NULL, 'passenger', 35000,  NULL),
('Le Thi Be',      'kid@gmail.com',    '0988888805', NULL, 'passenger', 500000, NULL);

-- =====================================================
-- BƯỚC 2: RFID CARDS
-- =====================================================
INSERT INTO rfid_cards (card_uid, user_id, status) VALUES
('CARD_UID_001', 4, 'active'),
('CARD_UID_002', 5, 'active'),
('CARD_UID_003', 6, 'active'),
('CARD_UID_004', 7, 'active'),
('CARD_UID_005', 8, 'lost');

-- =====================================================
-- BƯỚC 3: BUSES
-- =====================================================
INSERT INTO buses (license_plate, iot_device_id, capacity, status) VALUES
('29B-12345', 'ESP32_MAIN_BUS01', 50, 'active'),   -- ID 1
('29B-67890', 'ESP32_MAIN_BUS02', 45, 'active'),   -- ID 2
('29B-99999', 'ESP32_MAIN_BUS03', 40, 'maintenance'); -- ID 3

-- =====================================================
-- BƯỚC 4: ROUTES
-- =====================================================
INSERT INTO routes (route_name, start_point, end_point, estimated_duration, ticket_price, stops) VALUES
(
 'Tuyen 01: Ben Thanh - Cho Lon',
 'Ben Thanh',
 'Cho Lon',
 45,
 7000,
 '[{"id":1,"name":"Ben Thanh"},{"id":2,"name":"DH KHTN"},{"id":3,"name":"Cho Lon"}]'
),
(
 'Tuyen 02: My Dinh - Giap Bat',
 'My Dinh',
 'Giap Bat',
 60,
 8000,
 '[{"id":1,"name":"My Dinh"},{"id":2,"name":"Cau Giay"},{"id":3,"name":"Nga Tu So"},{"id":4,"name":"Giap Bat"}]'
);

-- =====================================================
-- BƯỚC 5: DEVICES (IoT)
-- =====================================================
INSERT INTO devices (hardware_id, name, type, bus_id, firmware_version, status, config) VALUES
('GW-001', 'Gateway Xe 01', 'gateway', 1, '1.0.5', 'online', '{"ip":"192.168.1.10"}'),
('GPS-001','GPS Xe 01',     'gps_tracker',1,'1.2.0','online','{}'),
('RF-001', 'RFID Truoc',    'rfid_reader',1,'1.0.0','online','{}'),

('GW-002', 'Gateway Xe 02', 'gateway', 2, '1.0.5', 'online', '{"ip":"192.168.1.11"}'),
('RF-002', 'RFID Truoc',    'rfid_reader',2,'1.0.0','online','{}'),

('GPS-NEW','GPS Kho',       'gps_tracker',NULL,'1.0.0','offline','{}');

-- =====================================================
-- BƯỚC 6: ASSIGNMENTS (CHUYẾN XE)
-- =====================================================
INSERT INTO assignments (driver_id, bus_id, route_id, start_time, end_time, status) VALUES
-- Chuyến đã xong
(2, 1, 1, NOW() - INTERVAL '1 day', NOW() - INTERVAL '23 hours', 'completed'),

-- 🔥 Chuyến ĐANG CHẠY (test realtime)
(3, 2, 2, NOW() - INTERVAL '30 minutes', NOW() + INTERVAL '30 minutes', 'in_progress'),

-- Chuyến tương lai
(2, 1, 2, NOW() + INTERVAL '1 day', NOW() + INTERVAL '1 day 1 hour', 'scheduled');

-- =====================================================
-- BƯỚC 7: PASSENGER LOGS (QUẸT THẺ)
-- =====================================================
-- Kết quả hiện tại: còn 2 hành khách (UID_002, UID_003)
INSERT INTO passenger_logs (bus_id, assignment_id, card_uid, event_type, timestamp, gps_location) VALUES
(2, 2, 'CARD_UID_001', 'check_in',  NOW() - INTERVAL '25 minutes', '{"lat":21.01,"lng":105.81}'),
(2, 2, 'CARD_UID_002', 'check_in',  NOW() - INTERVAL '20 minutes', '{"lat":21.02,"lng":105.82}'),
(2, 2, 'CARD_UID_001', 'check_out', NOW() - INTERVAL '10 minutes', '{"lat":21.03,"lng":105.83}'),
(2, 2, 'CARD_UID_003', 'check_in',  NOW() - INTERVAL '5 minutes',  '{"lat":21.04,"lng":105.84}');

-- =====================================================
-- BƯỚC 8: INCIDENTS
-- =====================================================
INSERT INTO incidents (assignment_id, reported_by, type, description, severity, status) VALUES
(2, 3, 'iot_error', 'Dau doc RFID cua sau chap chon', 'low', 'open'),
(1, 2, 'gps_lost', 'Mat GPS 3 phut', 'medium', 'resolved');

-- =====================================================
-- BƯỚC 9: FIRMWARE LOGS
-- =====================================================
INSERT INTO firmware_logs (device_id, version_from, version_to, status, updated_at) VALUES
((SELECT id FROM devices WHERE hardware_id='GW-001'), '1.0.0', '1.0.5', 'success', NOW() - INTERVAL '5 days'),
((SELECT id FROM devices WHERE hardware_id='GW-002'), '1.0.3', '1.0.5', 'success', NOW() - INTERVAL '2 days');
