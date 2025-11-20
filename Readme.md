# SmartGate ESP32 - README

## 1. Sơ đồ đấu nối phần cứng (Hardware Pinout)

**Lưu ý:** Dự án sử dụng thư viện ESP32Servo và MFRC522, các chân được
cấu hình cụ thể trong code như sau:

### Bảng đấu nối

  -------------------------------------------------------------------------
  Linh kiện          Chân linh kiện     Chân ESP32 (GPIO)       Ghi chú
  ------------------ ------------------ ----------------------- -----------
  **Servo Motor**    Signal (Cam/Vàng)  GPIO 13                 Điều khiển
                                                                góc mở cửa

                     VCC                5V (Vin)                Nguồn riêng
                                                                nếu Servo
                                                                lớn

                     GND                GND                     

  **RFID RC522**     SDA (SS)           GPIO 5                  Chip Select

                     SCK                GPIO 18                 SPI Clock

                     MOSI               GPIO 23                 SPI MOSI

                     MISO               GPIO 19                 SPI MISO

                     RST                GPIO 22 (hoặc 3.3V)     Reset

                     3.3V               3.3V                    Tuyệt đối
                                                                không cắm
                                                                5V

                     GND                GND                     

  **LCD 1602 (I2C)** SDA                GPIO 25                 Chân tùy
                                                                chỉnh

                     SCL                GPIO 27                 Chân tùy
                                                                chỉnh

                     VCC                5V                      

                     GND                GND                     

  **Cảm biến IR**    Signal             GPIO 4                  Cảm biến
                                                                vật
                                                                cản/người
                                                                đi qua

  **Động cơ rung**   Signal (+)         GPIO 2                  Phản hồi
                                                                xúc giác
                                                                khi mở

  **Đèn LED**        Anode (+)          GPIO 15                 Báo trạng
                                                                thái cửa mở
  -------------------------------------------------------------------------

------------------------------------------------------------------------

## 2. Các tính năng chính của sản phẩm

### A. Tính năng Hệ thống & Bảo mật

#### **WiFi Manager (AP Mode)**

-   Tự động phát WiFi *SmartGate_Setup* khi không tìm thấy WiFi cũ.
-   Cho phép cấu hình WiFi mà không cần upload lại firmware.

#### **Lưu trữ Flash (Preferences)**

-   Lưu *WiFi SSID/Pass*, *MQTT User/Pass* và *Device ID*.

#### **Cơ chế Kích hoạt thiết bị (Device Activation)**

1.  Thiết bị khởi động ở trạng thái **Chưa kích hoạt**.
2.  Người dùng nhập Device ID trên Web.
3.  Thiết bị gửi yêu cầu kích hoạt lên MQTT Server.
4.  Admin gửi phê duyệt để thiết bị chuyển sang trạng thái hoạt động.

#### **An toàn cửa tự động**

-   Dùng cảm biến IR để phát hiện người đi qua.
-   Cửa tự đóng sau 10 giây hoặc sau khi không còn vật cản.
-   **Không đóng cửa khi còn vật cản**.

------------------------------------------------------------------------

### B. Tính năng Web Server

-   Giao diện **Responsive**.
-   **Setup Page:** nhập User/Pass MQTT + Device ID.
-   **Control Page:** mở/đóng cửa, xem trạng thái RFID, gửi message LCD.

------------------------------------------------------------------------

## 3. Tài liệu API (Backend / App Developer)

Thiết bị hỗ trợ **MQTT** và **HTTP**.

------------------------------------------------------------------------

## A. MQTT API (Điều khiển từ xa / Cloud)

### **Cấu hình Broker**

-   **Host:** 76bf78e5731240cbb090e3284089c085.s1.eu.hivemq.cloud\
-   **Port:** 8883 (SSL/TLS)

------------------------------------------------------------------------

### 1. Luồng kích hoạt thiết bị

#### **Thiết bị gửi yêu cầu**

-   **Topic:** `admin/request`\
-   **Payload:** `Yeu cau kich hoat: [DEVICE_ID]`

#### **Admin phê duyệt**

-   **Topic:** `admin/approve`\
-   **Payload:** `[DEVICE_ID]`

------------------------------------------------------------------------

### 2. Điều khiển & Giám sát (Sau khi kích hoạt)

Thay `[DEVICE_ID]` bằng mã thực (VD: GATE_VIP_01)

  -------------------------------------------------------------------------------
  Chức năng             Topic                   Payload           Hướng
  --------------------- ----------------------- ----------------- ---------------
  Mở cửa                `[DEVICE_ID]/control`   OPEN              Server → ESP32

  Đóng cửa              `[DEVICE_ID]/control`   CLOSE             Server → ESP32

  Gửi UID thẻ           `[DEVICE_ID]/rfid`      AB 12 CD 34       ESP32 → Server

  Gửi log               `[DEVICE_ID]/log`       Opened by         ESP32 → Server
                                                Web/RFID          

  Gửi tin lên LCD       `[DEVICE_ID]/message`   Hello World       Server → ESP32
  -------------------------------------------------------------------------------

------------------------------------------------------------------------

## B. HTTP API (Điều khiển LAN)

### 1. **Đăng ký thiết bị**

-   **URL:** `/register`\
-   **Method:** POST\
-   **Form Data:**
    -   `user`: MQTT Username\
    -   `pass`: MQTT Password\
    -   `devid`: Device ID\
-   **Response:** Chuyển hướng trang chủ hoặc báo lỗi.

------------------------------------------------------------------------

### 2. **Mở cửa**

-   **URL:** `/open`\
-   **Method:** GET\
-   Servo mở cửa và kích hoạt rung.

------------------------------------------------------------------------

### 3. **Đóng cửa**

-   **URL:** `/close`\
-   **Method:** GET

------------------------------------------------------------------------

### 4. **Factory Reset**

-   **URL:** `/reset`\
-   **Method:** GET\
-   Xóa Flash và khởi động lại.

------------------------------------------------------------------------

## 4. Hướng dẫn sử dụng nhanh (User Guide)

1.  **Cấp nguồn** → LCD hiển thị "Starting..."
2.  **Kết nối WiFi lần đầu:**
    -   Điện thoại → WiFi: `SmartGate_Setup`
    -   Mật khẩu: `12345678`
    -   Truy cập: `192.168.4.1`
3.  **Đăng ký & Kích hoạt:**
    -   Nhập MQTT User/Pass + DeviceID.
    -   Thiết bị sẽ hiển thị "DANG CHO SERVER DUYET".
    -   Admin gửi duyệt qua topic `admin/approve`.
4.  **Sử dụng:**
    -   Quẹt thẻ RFID hoặc điều khiển qua Web.

------------------------------------------------------------------------

## 🚨 Troubleshooting (Khắc phục lỗi)

### **Lỗi: "Ket noi MQTT that bai"**

-   Kiểm tra đúng Username/Password HiveMQ.
-   Kiểm tra router có Internet.

### **Lỗi LCD không hiển thị**

-   Chỉnh biến trở contrast trên module I2C.
-   Kiểm tra SDA (25) / SCL (27).

### **Lỗi quẹt thẻ không nhận**

-   RC522 chỉ dùng **3.3V**, tuyệt đối không dùng 5V.
-   Kiểm tra dây kết nối.


🛠️ Hướng dẫn Nạp code MicroPython bằng mpremote

Bước 1: Cài đặt mpremote
    pip install mpremote
Bước 2: Tìm cổng COM của ESP32
    mpremote connect list
Bước 3: Lệnh nạp code
    mpremote connect COM4 cp main.py :main.py
Bước 4: (Tùy chọn) Chạy code ngay lập tức
    mpremote connect COM4 reset

Hướng dẫn Nạp Nạp Firmware bằng esptool
1. Xóa sạch toàn bộ Flash
    esptool --port COM4  erase_flash
2. Nạp Firmware
    esptool --port COM4 --baud 460800 write_flash 0x1000 ESP32_GENERIC-20250911-v1.26.1.bin