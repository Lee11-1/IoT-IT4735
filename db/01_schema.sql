-- Tạo Enum để quản lý Role (Phân quyền FC-01-03)
CREATE TYPE user_role AS ENUM ('system_admin', 'admin', 'staff', 'driver', 'inspector', 'passenger');

-- Tạo bảng Users
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    employee_code VARCHAR(50) UNIQUE,
    email VARCHAR(100) UNIQUE,
    phone VARCHAR(20) UNIQUE,
    password VARCHAR(255) DEFAULT NULL,
    full_name VARCHAR(100),
    avatar_url TEXT,
    role user_role DEFAULT 'passenger',
    wallet_balance INTEGER DEFAULT 0,
    is_locked BOOLEAN DEFAULT FALSE, -- Phục vụ FC-01-05
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index để tìm kiếm nhanh khi đăng nhập (FC-01-01)
CREATE INDEX idx_users_login ON users(email, phone, employee_code);

-- 1. Tạo bảng Xe Bus (FC-02-01)
CREATE TABLE IF NOT EXISTS buses (
    id SERIAL PRIMARY KEY,
    license_plate VARCHAR(20) UNIQUE NOT NULL, -- Biển số
    iot_device_id VARCHAR(50) UNIQUE,          -- ID thiết bị IoT
    capacity INTEGER NOT NULL,                 -- Sức chứa
    status VARCHAR(20) DEFAULT 'active',       -- active, maintenance
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tạo bảng Tuyến đường (FC-02-02)
CREATE TABLE IF NOT EXISTS routes (
    id SERIAL PRIMARY KEY,
    route_name VARCHAR(100) NOT NULL,          -- Tên tuyến (VD: Tuyến 01)
    start_point VARCHAR(255),                  -- Điểm đầu
    end_point VARCHAR(255),                    -- Điểm cuối
    estimated_duration INTEGER,                -- Thời gian dự kiến (phút)
    ticket_price INTEGER,
    stops JSONB,                               -- Danh sách điểm dừng (lưu dạng JSON)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tạo bảng Phân công tài xế (FC-02-03)
CREATE TABLE IF NOT EXISTS assignments (
    id SERIAL PRIMARY KEY,
    driver_id INTEGER REFERENCES users(id),    -- Link tới bảng Users
    bus_id INTEGER REFERENCES buses(id),       -- Link tới bảng Buses
    route_id INTEGER REFERENCES routes(id),    -- Link tới bảng Routes
    start_time TIMESTAMP NOT NULL,             -- Thời gian bắt đầu ca
    end_time TIMESTAMP NOT NULL,               -- Thời gian kết thúc ca
    status VARCHAR(20) DEFAULT 'scheduled',    -- scheduled, in_progress, completed
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Tạo bảng Báo cáo sự cố (FC-02-05)
CREATE TABLE IF NOT EXISTS incidents (
    id SERIAL PRIMARY KEY,
    assignment_id INTEGER REFERENCES assignments(id), -- Sự cố thuộc ca chạy nào
    reported_by INTEGER REFERENCES users(id),         -- Ai báo cáo
    type VARCHAR(50) NOT NULL,                        -- Loai loi: iot_error, overload, camera_fail...
    description TEXT,
    severity VARCHAR(20) DEFAULT 'medium',            -- low, medium, high
    status VARCHAR(20) DEFAULT 'open',                -- open, resolved
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. [SỬA LỚN] Bảng ghi nhận lịch sử Quẹt thẻ (Passenger Logs)
-- Dữ liệu từ ESP32 gửi lên: { card_uid, event, gps, timestamp }
CREATE TABLE IF NOT EXISTS passenger_logs (
    id SERIAL PRIMARY KEY,
    bus_id INTEGER REFERENCES buses(id),
    assignment_id INTEGER REFERENCES assignments(id), -- Có thể NULL nếu xe chưa được phân công
    
    card_uid VARCHAR(50) NOT NULL,        -- Lưu mã thẻ trực tiếp để tra cứu nhanh
    
    event_type VARCHAR(20) NOT NULL,      -- 'check_in' (Lên), 'check_out' (Xuống)
    
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    gps_location JSONB,                   -- {lat, long} tại điểm quẹt
    
    is_synced BOOLEAN DEFAULT TRUE,       -- Đánh dấu dữ liệu sync từ thẻ nhớ SD (nếu mất mạng)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index để query lịch sử nhanh hơn
CREATE INDEX IF NOT EXISTS idx_passenger_logs_assignment ON passenger_logs(assignment_id);
CREATE INDEX IF NOT EXISTS idx_passenger_logs_bus_time ON passenger_logs(bus_id, timestamp);

-- 1. Tạo Enum trạng thái thiết bị
DROP TYPE IF EXISTS device_status CASCADE;
CREATE TYPE device_status AS ENUM ('online', 'offline', 'error', 'maintenance', 'updating');

-- 2. Tạo Enum loại thiết bị
DROP TYPE IF EXISTS device_type CASCADE;
CREATE TYPE device_type AS ENUM ('gateway', 'camera_ai', 'counter_sensor', 'gps_tracker', 'rfid_reader');

-- 3. Tạo bảng Devices (FC-04-01)
CREATE TABLE IF NOT EXISTS devices (
    id SERIAL PRIMARY KEY,
    hardware_id VARCHAR(50) UNIQUE NOT NULL,   -- MAC Address hoặc Serial Number
    name VARCHAR(100),                         -- Tên gợi nhớ (VD: Cam Cửa Trước)
    type device_type NOT NULL,                 -- Loại thiết bị
    bus_id INTEGER REFERENCES buses(id) ON DELETE SET NULL, -- Gắn với xe nào
    firmware_version VARCHAR(20) DEFAULT '1.0.0',
    status device_status DEFAULT 'offline',
    last_ping TIMESTAMP,                       -- Thời điểm cuối cùng online
    config JSONB DEFAULT '{}',                 -- Cấu hình thiết bị (threshold, IP...)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Tạo bảng Lịch sử OTA (FC-04-02)
CREATE TABLE IF NOT EXISTS firmware_logs (
    id SERIAL PRIMARY KEY,
    device_id INTEGER REFERENCES devices(id),
    version_from VARCHAR(20),
    version_to VARCHAR(20),
    status VARCHAR(20), -- success, failed, pending
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index cho việc tìm kiếm thiết bị nhanh
CREATE INDEX IF NOT EXISTS idx_devices_hardware ON devices(hardware_id);
CREATE INDEX IF NOT EXISTS idx_devices_bus ON devices(bus_id);
-- 3. [MỚI] Tạo bảng Quản lý thẻ RFID
-- Bảng này map mã thẻ cứng (UID) với ID người dùng trong DB
CREATE TABLE rfid_cards (
    id SERIAL PRIMARY KEY,
    card_uid VARCHAR(50) UNIQUE NOT NULL, -- Mã UID đọc từ ESP32 (VD: "A3 B2 11 FF")
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'active',  -- active, lost, blocked
    issued_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_rfid_card_uid ON rfid_cards(card_uid);