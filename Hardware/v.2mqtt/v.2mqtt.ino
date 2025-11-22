#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <MFRC522v2.h>
#include <MFRC522DriverSPI.h>
#include <MFRC522DriverPinSimple.h>
#include <MFRC522Debug.h>
#include <ESP32Servo.h>

// ================= CẤU HÌNH WIFI & MQTT =================
const char* ssid = "TP-Link_847E";      // Tên Wifi
const char* password = "39926227";      // Mật khẩu Wifi

const char* mqtt_server = "76bf78e5731240cbb090e3284089c085.s1.eu.hivemq.cloud";
const int mqtt_port = 8883;
const char* mqtt_username = "carController"; // MQTT User
const char* mqtt_password = "Khaito4224!";   // MQTT Password

// Topic MQTT
const char* topic_rfid = "esp32/rfid"; 
const char* topic_log = "esp32/log";
const char* topic_control = "esp32/control"; // Topic nhận lệnh điều khiển

WiFiClientSecure espClient;
PubSubClient client(espClient);

// ================= CẤU HÌNH PHẦN CỨNG (PINS) =================
const int vibrationPin = 2;   // Module Rung (D2)
const int servoPin = 22;      // Servo (D22)
const int ssPin = 5;          // RFID SS (D5)
const int irPin = 4;          // Cảm biến hồng ngoại (D4)

// ================= BIẾN QUẢN LÝ TRẠNG THÁI =================
const unsigned long VIBRATION_DURATION = 200;   // Rung 200ms
const unsigned long SAFETY_TIMEOUT = 10000;     // 10s tự đóng nếu kẹt

unsigned long vibrationStartTime = 0;
unsigned long gateOpenTime = 0;
unsigned long lastMsg = 0; // Định thời gian gửi heartbeat MQTT

bool isVibrating = false;
bool isGateOpen = false;
bool hasPersonEntered = false;

Servo myServo;

// Cấu hình RFID
MFRC522DriverPinSimple ss_pin(ssPin);
MFRC522DriverSPI driver{ss_pin};
MFRC522 mfrc522{driver};

// ================= KHAI BÁO TRƯỚC HÀM (Prototype) =================
void publishMessage(const char* topic, String payload, boolean retained);

// ================= CÁC HÀM ĐIỀU KHIỂN (Đưa lên trên để callback gọi được) =================

// 1. Mở cửa
void openGate() {
  if (!isGateOpen) { // Chỉ mở nếu đang đóng
    myServo.write(90);   // Góc mở 90 độ
    isGateOpen = true;
    hasPersonEntered = false; 
    gateOpenTime = millis();
    Serial.println("COMMAND: Gate Opened");
    publishMessage(topic_log, "Gate Opened", false);
  }
}

// 2. Đóng cửa
void closeGate() {
  if (isGateOpen) { // Chỉ đóng nếu đang mở
    myServo.write(0);    // Góc đóng 0 độ
    isGateOpen = false;
    hasPersonEntered = false;
    Serial.println("COMMAND: Gate Closed");
    publishMessage(topic_log, "Gate Closed", false);
  }
}

// ================= CÁC HÀM HỖ TRỢ MẠNG =================

// 3. Kết nối WiFi
void setup_wifi() {
  delay(10);
  Serial.println();
  Serial.print("Connecting to ");
  Serial.println(ssid);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi connected");
  Serial.println("IP address: ");
  Serial.println(WiFi.localIP());
}

// 4. Callback MQTT: Xử lý tin nhắn nhận được
void callback(char* topic, byte* payload, unsigned int length) {
  String message = "";
  for (int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  Serial.print("MQTT Received [");
  Serial.print(topic);
  Serial.print("]: ");
  Serial.println(message);

  // Kiểm tra topic điều khiển
  if (String(topic) == topic_control) {
    if (message == "OPEN") {
      Serial.println("-> Executing OPEN command");
      openGate();
      // Có thể kích hoạt rung nhẹ để báo hiệu
      digitalWrite(vibrationPin, HIGH);
      isVibrating = true;
      vibrationStartTime = millis();
    } 
    else if (message == "CLOSE") {
      Serial.println("-> Executing CLOSE command");
      closeGate();
    }
  }
}

// 5. Gửi tin nhắn MQTT
void publishMessage(const char* topic, String payload, boolean retained) {
  if (client.publish(topic, payload.c_str(), retained)) {
    Serial.println("MQTT sent [" + String(topic) + "]: " + payload);
  } else {
    Serial.println("MQTT send failed");
  }
}

// 6. Kết nối lại MQTT khi mất kết nối
void reconnect() {
  if (WiFi.status() != WL_CONNECTED) return;

  if (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    String clientID = "ESP32Client-";
    clientID += String(random(0xffff), HEX);
    
    if (client.connect(clientID.c_str(), mqtt_username, mqtt_password)) {
      Serial.println("connected");
      publishMessage(topic_log, "System Online", false);
      
      // --- QUAN TRỌNG: Đăng ký nhận tin nhắn từ topic control ---
      client.subscribe(topic_control);
      Serial.print("Subscribed to: ");
      Serial.println(topic_control);
      
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" try again later");
    }
  }
}

// ================= SETUP =================
void setup() {
  Serial.begin(115200);
  while (!Serial) delay(1);

  // Cấu hình chân
  pinMode(vibrationPin, OUTPUT);
  digitalWrite(vibrationPin, LOW);
  pinMode(irPin, INPUT);

  // Cấu hình Servo
  myServo.attach(servoPin);
  myServo.write(0); // Đóng cửa lúc khởi động

  // Khởi tạo WiFi & MQTT
  setup_wifi();
  espClient.setInsecure(); 
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback); // Đăng ký hàm xử lý tin nhắn

  // Khởi tạo RFID
  mfrc522.PCD_Init();
  MFRC522Debug::PCD_DumpVersionToSerial(mfrc522, Serial);
  
  Serial.println(F("HE THONG SAN SANG..."));
}

// ================= LOOP =================
void loop() {
  // 1. Duy trì kết nối MQTT
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  unsigned long currentMillis = millis();

  // 2. Xử lý Rung (Non-blocking)
  if (isVibrating && (currentMillis - vibrationStartTime >= VIBRATION_DURATION)) {
    digitalWrite(vibrationPin, LOW);
    isVibrating = false;
  }

  // 3. Xử lý Cổng Tự động (IR Sensor logic)
  if (isGateOpen) {
    int irStatus = digitalRead(irPin); // LOW = Có vật cản

    // Người bắt đầu đi qua
    if (irStatus == LOW) {
      if (!hasPersonEntered) {
        Serial.println("🚶 Phat hien nguoi...");
        hasPersonEntered = true;
      }
      gateOpenTime = currentMillis; // Reset timeout
    }

    // Người đã đi qua xong
    if (hasPersonEntered && irStatus == HIGH) {
      delay(500); // Chờ một chút cho an toàn
      Serial.println("✅ Nguoi da qua -> Dong cua.");
      closeGate();
      return; 
    }
    
    // Timeout an toàn: Nếu mở quá 10s mà không thấy ai đi qua -> Tự đóng
    if (currentMillis - gateOpenTime > SAFETY_TIMEOUT) {
       Serial.println("⏳ Timeout -> Tu dong dong cua.");
       closeGate();
       return;
    }

    return; // Nếu cổng mở, không quét thẻ mới
  }

  // 4. Gửi Heartbeat (tùy chọn)
  if (currentMillis - lastMsg > 10000) { 
    lastMsg = currentMillis;
    // publishMessage(topic_log, "heartbeat", false); 
  }

  // 5. QUÉT THẺ RFID
  if (!mfrc522.PICC_IsNewCardPresent()) return;
  if (!mfrc522.PICC_ReadCardSerial()) return;

  // --- XỬ LÝ KHI CÓ THẺ ---
  Serial.println("🔑 Phat hien the!");

  // Tạo chuỗi UID
  String uidStr = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    if (mfrc522.uid.uidByte[i] < 0x10) uidStr += "0";
    uidStr += String(mfrc522.uid.uidByte[i], HEX);
    if (i < mfrc522.uid.size - 1) uidStr += " ";
  }
  uidStr.toUpperCase();

  // In ra Serial
  Serial.println("UID Tag: " + uidStr);

  // Gửi UID lên MQTT
  publishMessage(topic_rfid, uidStr, false);

  // Mở cổng & Rung
  openGate();
  digitalWrite(vibrationPin, HIGH);
  isVibrating = true;
  vibrationStartTime = currentMillis;

  // Dừng thẻ
  mfrc522.PICC_HaltA();
  mfrc522.PCD_StopCrypto1();
}