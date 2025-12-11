#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <MFRC522v2.h>
#include <MFRC522DriverSPI.h>
#include <MFRC522DriverPinSimple.h>
#include <MFRC522Debug.h>
#include <ESP32Servo.h>
#include <Preferences.h> 
#include <Wire.h> 
#include <LiquidCrystal_I2C.h> 
#include <WebServer.h>
#include <WiFiManager.h> 
#include <esp_now.h> // THÊM: Thư viện ESP-NOW

// ================= CẤU TRÚC DỮ LIỆU ESP-NOW =================
// Phải khớp hoàn toàn với Sender (ESP8266)
typedef struct struct_message {
  int id;
  char uid[32]; // Chuỗi chứa mã thẻ
  unsigned int readingId;
} struct_message;

struct_message incomingReadings;
volatile bool newEspNowMessage = false; // Cờ báo hiệu có tin nhắn mới

// ================= CẤU HÌNH CỐ ĐỊNH MQTT =================
const char* mqtt_server_host = "76bf78e5731240cbb090e3284089c085.s1.eu.hivemq.cloud";
const int mqtt_port = 8883;

// ================= BIẾN LƯU CẤU HÌNH =================
char mqtt_user[50] = ""; 
char mqtt_pass[50] = ""; 
char device_id[50] = ""; 

bool isActivated = false;      
bool isWaitingForServer = false; 

const char* topic_admin_request = "admin/request"; 
const char* topic_admin_approve = "admin/approve"; 

WiFiClientSecure espClient;
PubSubClient client(espClient);
Preferences preferences;
WebServer server(80); 
LiquidCrystal_I2C lcd(0x27, 16, 2);

// ================= PHẦN CỨNG =================
const int servoPin = 13; const int vibrationPin = 2; const int ledPin = 15;
const int ssPin = 5; const int irPin = 4;
const int lcdSdaPin = 25; const int lcdSclPin = 27;

Servo myServo;
MFRC522DriverPinSimple ss_pin(ssPin);
MFRC522DriverSPI driver{ss_pin};
MFRC522 mfrc522{driver};

bool isGateOpen = false;
bool hasPersonEntered = false;
unsigned long gateOpenTime = 0;
bool isVibrating = false;
unsigned long vibrationStartTime = 0;
String lastUid = "---";

// ================= HÀM CALLBACK ESP-NOW =================
// Hàm này chạy trong vùng ngắt, không được dùng Serial quá nhiều hay MQTT ở đây
void OnDataRecv(const uint8_t * mac, const uint8_t *incomingData, int len) {
  memcpy(&incomingReadings, incomingData, sizeof(incomingReadings));
  newEspNowMessage = true; // Bật cờ để xử lý trong loop
}

// ================= HÀM TRỢ GIÚP =================
String getTopic(String suffix) {
  return String(device_id) + "/" + suffix;
}

void showLCD(String line1, String line2) {
  lcd.clear(); lcd.setCursor(0, 0); lcd.print(line1); lcd.setCursor(0, 1); lcd.print(line2);
}

void publishMessage(String topic, String payload, boolean retained) {
  if (client.connected()) client.publish(topic.c_str(), payload.c_str(), retained);
}

// ================= GIAO DIỆN WEB =================
String getRegisterPage() {
  String html = "<!DOCTYPE html><html><head><meta name='viewport' content='width=device-width, initial-scale=1'><style>";
  html += "body{font-family:Arial;text-align:center;margin-top:20px;background:#f0f2f5}.card{background:white;padding:20px;margin:auto;max-width:350px;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,0.1)}";
  html += "input{width:90%;padding:10px;margin:8px 0;border:1px solid #ddd;border-radius:5px}";
  html += ".btn{background:#007bff;color:white;padding:12px;border:none;border-radius:5px;width:100%;cursor:pointer;font-weight:bold}";
  html += "</style></head><body><div class='card'><h2>Dang Ky Thiet Bi</h2>";
  
  if (isWaitingForServer) {
    html += "<h3 style='color:#e67e22'>DANG CHO SERVER DUYET...</h3>";
    html += "<p>Da gui yeu cau ID: <b>" + String(device_id) + "</b></p>";
    html += "<p>Vui long gui lenh MQTT vao topic: <b>admin/approve</b> voi noi dung la ID thiet bi.</p>";
    html += "<script>setTimeout(function(){location.reload()}, 3000);</script>"; 
  } else {
    html += "<form action='/register' method='POST'>";
    html += "<label>MQTT Username:</label><br><input type='text' name='user' required value='" + String(mqtt_user) + "'><br>";
    html += "<label>MQTT Password:</label><br><input type='password' name='pass' required value='" + String(mqtt_pass) + "'><br>";
    html += "<label>MA DINH DANH (Device ID):</label><br><input type='text' name='devid' placeholder='VD: GATE_NHA_01' required><br>";
    html += "<input type='submit' class='btn' value='GUI YEU CAU KICH HOAT'>";
    html += "</form>";
  }
  html += "</div></body></html>";
  return html;
}

String getControlPage() {
  String html = "<!DOCTYPE html><html><head><meta name='viewport' content='width=device-width, initial-scale=1'><meta http-equiv='refresh' content='5'><style>";
  html += "body{font-family:Arial;text-align:center;margin-top:20px;background:#e8f5e9}.card{background:white;padding:20px;margin:auto;max-width:400px;border-radius:10px;box-shadow:0 4px 8px rgba(0,0,0,0.1)}";
  html += ".btn{padding:15px;margin:10px;border:none;border-radius:5px;color:white;width:80%;font-size:18px}.open{background:#28a745}.close{background:#dc3545}.reset{background:#6c757d;font-size:14px;width:50%}";
  html += "</style></head><body><div class='card'>";
  html += "<h2>" + String(device_id) + "</h2>"; 
  html += "<p>Trang thai: <b>" + String(isGateOpen ? "MO" : "DONG") + "</b></p>";
  html += "<p>UID tai cho: " + lastUid + "</p>";
  html += "<p>Remote RFID Last: " + String(incomingReadings.uid) + "</p>"; // Hiển thị thêm thông tin từ ESP-NOW
  html += "<a href='/open'><button class='btn open'>MO CONG</button></a>";
  html += "<a href='/close'><button class='btn close'>DONG CONG</button></a>";
  html += "<br><br><a href='/reset'><button class='btn reset'>XOA CAU HINH & DANG XUAT</button></a>";
  html += "</div></body></html>";
  return html;
}

// ================= ROUTE HANDLERS =================
void handleRoot() {
  if (isActivated) server.send(200, "text/html", getControlPage());
  else server.send(200, "text/html", getRegisterPage());
}

void handleRegister() {
  if (server.hasArg("user") && server.hasArg("pass") && server.hasArg("devid")) {
    String u = server.arg("user");
    String p = server.arg("pass");
    String d = server.arg("devid");
    u.toCharArray(mqtt_user, 50);
    p.toCharArray(mqtt_pass, 50);
    d.toCharArray(device_id, 50);

    String clientID = "Setup-" + String(random(0xffff), HEX);
    if (client.connect(clientID.c_str(), mqtt_user, mqtt_pass)) {
      client.publish(topic_admin_request, ("Yeu cau kich hoat: " + String(device_id)).c_str());
      client.subscribe(topic_admin_approve); 
      isWaitingForServer = true;
      showLCD("Cho Kich Hoat...", device_id);
      server.sendHeader("Location", "/"); server.send(303);
    } else {
      server.send(200, "text/plain", "Ket noi MQTT that bai. Sai User/Pass?");
    }
  } else {
    server.send(400, "text/plain", "Thieu thong tin");
  }
}

void handleReset() {
  preferences.begin("config", false);
  preferences.clear(); 
  preferences.end();
  ESP.restart();
}

void handleWebOpen() {
  if (!isActivated) return;
  openGate();
  triggerVibration();
  server.sendHeader("Location", "/"); server.send(303);
}

void handleWebClose() {
  if (!isActivated) return;
  closeGate();
  server.sendHeader("Location", "/"); server.send(303);
}

// ================= LOGIC ĐIỀU KHIỂN =================
void openGate() {
  if (!isGateOpen) {
    myServo.write(90); isGateOpen = true; hasPersonEntered = false; gateOpenTime = millis();
    digitalWrite(ledPin, HIGH); showLCD(device_id, ">> CUA MO <<");
    publishMessage(getTopic("log"), "Opened by Web/RFID", false);
  }
}

void closeGate() {
  if (isGateOpen) {
    myServo.write(0); isGateOpen = false;
    digitalWrite(ledPin, LOW); showLCD(device_id, "CUA DONG");
    publishMessage(getTopic("log"), "Closed", false);
  }
}

void triggerVibration() {
  digitalWrite(vibrationPin, HIGH); isVibrating = true; vibrationStartTime = millis();
}

// ================= MQTT CALLBACK =================
void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String msg = "";
  for (int i = 0; i < length; i++) msg += (char)payload[i];
  
  if (!isActivated && String(topic) == topic_admin_approve) {
    if (msg == String(device_id)) { 
      isActivated = true;
      isWaitingForServer = false;
      preferences.begin("config", false);
      preferences.putString("user", mqtt_user);
      preferences.putString("pass", mqtt_pass);
      preferences.putString("devid", device_id);
      preferences.putBool("active", true);
      preferences.end();
      client.subscribe(getTopic("control").c_str());
      client.subscribe(getTopic("message").c_str());
      showLCD(device_id, "DA KICH HOAT!");
      publishMessage(getTopic("log"), "Device Activated Successfully", true);
    }
  }

  if (isActivated) {
    if (String(topic) == getTopic("control")) {
      if (msg == "OPEN") { openGate(); triggerVibration(); }
      else if (msg == "CLOSE") closeGate();
    }
    else if (String(topic) == getTopic("message")) {
      showLCD("Tin nhan:", msg);
    }
  }
}

// ================= SETUP =================
void setup() {
  Serial.begin(115200);
  
  pinMode(vibrationPin, OUTPUT); digitalWrite(vibrationPin, LOW);
  pinMode(ledPin, OUTPUT); digitalWrite(ledPin, LOW);
  pinMode(irPin, INPUT);
  myServo.attach(servoPin); myServo.write(0);
  
  Wire.begin(lcdSdaPin, lcdSclPin); lcd.init(); lcd.backlight();
  
  preferences.begin("config", false);
  isActivated = preferences.getBool("active", false);
  if (isActivated) {
    preferences.getString("user", "").toCharArray(mqtt_user, 50);
    preferences.getString("pass", "").toCharArray(mqtt_pass, 50);
    preferences.getString("devid", "").toCharArray(device_id, 50);
    showLCD("Loading...", device_id);
  } else {
    showLCD("CHUA KICH HOAT", "Can Setup Web");
  }
  preferences.end();

  // --- WIFI MANAGER ---
  WiFiManager wifiManager;
  wifiManager.setTimeout(180);
  if (!wifiManager.autoConnect("SmartGate_Setup", "12345678")) ESP.restart();
  
  Serial.println("WiFi OK: " + WiFi.localIP().toString());
  // IN RA KÊNH WIFI ĐỂ CẤU HÌNH CHO ESP8266 SENDER
  Serial.print("WiFi Channel: ");
  Serial.println(WiFi.channel()); 

  if(!isActivated) showLCD("IP Web Server:", WiFi.localIP().toString());

  // --- INIT ESP-NOW ---
  // ESP-NOW phải khởi tạo sau khi WiFi đã kết nối
  if (esp_now_init() != ESP_OK) {
    Serial.println("Error initializing ESP-NOW");
  } else {
    Serial.println("ESP-NOW Initialized");
    esp_now_register_recv_cb(OnDataRecv);
  }

  // --- SERVER & MQTT ---
  server.on("/", handleRoot);
  server.on("/register", HTTP_POST, handleRegister);
  server.on("/open", handleWebOpen);
  server.on("/close", handleWebClose);
  server.on("/reset", handleReset);
  server.begin();

  espClient.setInsecure();
  client.setServer(mqtt_server_host, mqtt_port);
  client.setCallback(mqttCallback);
  
  mfrc522.PCD_Init();
}

// ================= LOOP =================
void loop() {
  server.handleClient();

  // 1. MQTT Connection Logic
  if (WiFi.status() == WL_CONNECTED) {
    if (!client.connected()) {
      if (strlen(mqtt_user) > 0) {
        static unsigned long lastReconnect = 0;
        if (millis() - lastReconnect > 5000) {
          lastReconnect = millis();
          String cid = String(device_id) + "-" + String(random(0xffff), HEX);
          if (strlen(device_id) == 0) cid = "Guest-" + String(random(0xffff), HEX);
          
          if (client.connect(cid.c_str(), mqtt_user, mqtt_pass)) {
            Serial.println("MQTT Connected");
            if (isActivated) {
              client.subscribe(getTopic("control").c_str());
              client.subscribe(getTopic("message").c_str());
            } else if (isWaitingForServer) {
              client.subscribe(topic_admin_approve);
            }
          }
        }
      }
    } else {
      client.loop();
    }
  }

  // 2. XỬ LÝ DỮ LIỆU TỪ ESP-NOW (GỬI LÊN MQTT NGAY LẬP TỨC)
  if (newEspNowMessage) {
    newEspNowMessage = false; // Reset cờ
    
    Serial.print("Received form ESP-NOW. UID: ");
    Serial.println(incomingReadings.uid);

    if (isActivated) {
      // Topic sẽ là: [DeviceID]/rfid_remote
      // Payload dạng JSON để server dễ đọc: {"id":1, "uid":"..."}
      String jsonPayload = "{\"board_id\":" + String(incomingReadings.id) + ", \"uid\":\"" + String(incomingReadings.uid) + "\"}";
      
      publishMessage(getTopic("rfid_remote"), jsonPayload, false);
      Serial.println("Sent ESP-NOW data to MQTT");

      // TÙY CHỌN: Mở cổng luôn nếu nhận được tín hiệu từ ESP8266?
      // Uncomment dòng dưới nếu muốn mở cổng luôn
      // openGate(); triggerVibration();
    }
  }

  // 3. Logic RFID Tại Chỗ (Local) & Cửa
  if (!isActivated) return; 

  unsigned long currentMillis = millis();
  if (isVibrating && (currentMillis - vibrationStartTime >= 200)) {
    digitalWrite(vibrationPin, LOW); isVibrating = false;
  }

  if (isGateOpen) {
    if (digitalRead(irPin) == LOW) { if(!hasPersonEntered) hasPersonEntered = true; gateOpenTime = currentMillis; }
    if (hasPersonEntered && digitalRead(irPin) == HIGH) { delay(500); closeGate(); return; }
    if (currentMillis - gateOpenTime > 10000) { closeGate(); return; }
    return;
  }

  // Chỉ đọc thẻ local nếu không có việc gì khác
  if (!mfrc522.PICC_IsNewCardPresent() || !mfrc522.PICC_ReadCardSerial()) return;
  
  String uidStr = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
     if(mfrc522.uid.uidByte[i] < 0x10) uidStr += "0";
     uidStr += String(mfrc522.uid.uidByte[i], HEX);
     if (i < mfrc522.uid.size - 1) uidStr += " ";
  }
  uidStr.toUpperCase();
  lastUid = uidStr;
  
  // Gửi thông tin thẻ local lên MQTT
  publishMessage(getTopic("rfid"), uidStr, false);
  
  showLCD("Card:", uidStr);
  delay(1000);
  openGate();
  triggerVibration();
  mfrc522.PICC_HaltA(); mfrc522.PCD_StopCrypto1();
}