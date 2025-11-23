# Hệ thống Theo dõi Lên/Xuống Xe Bus (BusBoardingTracker)

Đây là backend cho dự án Hệ thống Theo dõi Lên/Xuống Xe Bus. Hệ thống được xây dựng bằng Node.js và Express, cung cấp các API để quản lý người dùng, xe bus, hành khách và các thiết bị IoT.

## Khởi chạy dự án

1. Cài đặt các dependencies:
   ```bash
   npm install
   ```

2. Tạo file `.env` ở thư mục gốc và cấu hình các biến môi trường cần thiết (ví dụ: `PORT`, chuỗi kết nối cơ sở dữ liệu).

3. Khởi chạy server:
   ```bash
   npm start
   ```

Server sẽ chạy tại `http://localhost:3000` (hoặc cổng bạn đã cấu hình).

## Chức năng các API

Dưới đây là danh sách các nhóm API và chức năng dự kiến của chúng.

---

### 1. User API

**Endpoint gốc**: `/api/users`

Quản lý thông tin tài khoản người dùng trong hệ thống (tài xế, quản trị viên, v.v.).

- `POST /api/users/create`: Đăng ký tài khoản mới.
- `POST /api/users/login`: Đăng nhập vào hệ thống.
Chú ý quyền chỉ dành cho system admin
---

### 2. Transport (Bus) API

**Endpoint gốc**: `/api/transport`

Quản lý thông tin về các phương tiện vận tải (xe bus).


---

### 3. Passenger API

**Endpoint gốc**: `/api/passengers`

Quản lý thông tin và hoạt động của hành khách.



---

### 4. Device API

**Endpoint gốc**: `/api/devices`

Quản lý các thiết bị IoT (ví dụ: máy quét thẻ trên xe bus).


