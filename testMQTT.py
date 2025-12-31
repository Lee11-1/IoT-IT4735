import paho.mqtt.client as mqtt
import time
import random

# --- CẤU HÌNH ---
MQTT_HOST = "76bf78e5731240cbb090e3284089c085.s1.eu.hivemq.cloud"
MQTT_PORT = 8883
MQTT_USER = "carController"
MQTT_PASS = "Khaito4224!"
IOT_DEVICE_ID = "ESP32_MAIN_BUS02"  # Thay đổi khớp với ID trên URL trình duyệt

# Danh sách mã thẻ giả lập
ALL_CARDS = [f"CARD_{i:03d}" for i in range(1, 21)] 
on_bus_passengers = [] # Danh sách thẻ hiện đang ở trên xe

def on_connect(client, userdata, flags, rc):
    if rc == 0:
        print(f"✅ Đã kết nối! Đang giả lập xe: {IOT_DEVICE_ID}")
    else:
        print(f"❌ Lỗi kết nối: {rc}")

client = mqtt.Client()
client.username_pw_set(MQTT_USER, MQTT_PASS)
client.tls_set()
client.on_connect = on_connect

try:
    client.connect(MQTT_HOST, MQTT_PORT)
    client.loop_start()

    while True:
        # 1. Quyết định hành động: Lên hay Xuống?
        # Nếu xe trống, bắt buộc phải là 'in'
        if not on_bus_passengers:
            action = "in"
        # Nếu xe đầy (ví dụ 15 người), ưu tiên cho 'out'
        elif len(on_bus_passengers) >= 15:
            action = "out"
        else:
            action = random.choice(["in", "out"])

        # 2. Chọn thẻ tương ứng với hành động
        if action == "in":
            # Lấy những thẻ chưa có trên xe
            available_cards = [c for c in ALL_CARDS if c not in on_bus_passengers]
            if not available_cards: continue
            
            card_uid = random.choice(available_cards)
            on_bus_passengers.append(card_uid)
        else:
            # Chọn một người đang ngồi trên xe để cho xuống
            card_uid = random.choice(on_bus_passengers)
            on_bus_passengers.remove(card_uid)

        # 3. Gửi MQTT
        topic = f"{IOT_DEVICE_ID}/rfid/{action}"
        client.publish(topic, card_uid)

        print(f"[{'LÊN' if action=='in' else 'XUỐNG'}] Thẻ: {card_uid} | Tổng khách hiện tại: {len(on_bus_passengers)}")
        
        time.sleep(random.randint(3, 7)) # Chờ ngẫu nhiên 3-7 giây mỗi lượt

except KeyboardInterrupt:
    print("\n🛑 Dừng giả lập.")
    client.disconnect()