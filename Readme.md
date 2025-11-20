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