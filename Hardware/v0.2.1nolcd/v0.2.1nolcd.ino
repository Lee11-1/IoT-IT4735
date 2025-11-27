#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <MFRC522v2.h>
#include <MFRC522DriverSPI.h>
#include <MFRC522DriverPinSimple.h>
#include <MFRC522Debug.h>
#include <ESP32Servo.h>

// --- THƯ VIỆN WEB CONFIG & WEB SERVER ---
#include <WebServer.h>
#include <DNSServer.h>
#include <WiFiManager.h> 

// ================= CẤU HÌNH MQTT =================
const char* mqtt_server = "76bf78e5731240cbb090e3284089c085.s1.eu.hivemq.cloud";
const int mqtt_port = 8883;
const char* mqtt_username = "carController"; 
const char* mqtt_password = "Khaito4224!";   

// Topic MQTT
const char* topic_rfid = "esp32/rfid"; 
const char* topic_log = "esp32/log";
const char* topic_control = "esp32/control"; 

WiFiClientSecure espClient;
PubSubClient client(espClient);

// ================= CẤU HÌNH WEB SERVER =================
WebServer server(80); 
String lastUid = "Chua co"; 

// ================= CẤU HÌNH PHẦN CỨNG =================
const int vibrationPin = 2;   // Rung (D2) - Thường là LED xanh trên ESP32
const int ledPin = 15;        // --- MỚI: Đèn LED báo trạng thái (D15) ---
const int servoPin = 13;      // Servo (D13)
const int ssPin = 5;          // RFID SS (D5)
const int irPin = 4;          // Cảm biến hồng ngoại (D4)

// ================= BIẾN TRẠNG THÁI =================
const unsigned long VIBRATION_DURATION = 200;   
const unsigned long SAFETY_TIMEOUT = 10000;     

unsigned long vibrationStartTime = 0;
unsigned long gateOpenTime = 0;
unsigned long lastMsg = 0; 

bool isVibrating = false;
bool isGateOpen = false;
bool hasPersonEntered = false;

Servo myServo;

// Cấu hình RFID
MFRC522DriverPinSimple ss_pin(ssPin);
MFRC522DriverSPI driver{ss_pin};
MFRC522 mfrc522{driver};

// ================= PROTOTYPE =================
void publishMessage(const char* topic, String payload, boolean retained);

// ================= CÁC HÀM ĐIỀU KHIỂN CỔNG =================
void openGate() {
  if (!isGateOpen) { 
    myServo.write(90);   
    isGateOpen = true;
    hasPersonEntered = false; 
    gateOpenTime = millis();
    
    // --- MỚI: Bật đèn LED khi mở cổng ---
    digitalWrite(ledPin, HIGH); 
    
    Serial.println("COMMAND: Gate Opened");
    publishMessage(topic_log, "Gate Opened", false);
  }
}

void closeGate() {
  if (isGateOpen) { 
    myServo.write(0);    
    isGateOpen = false;
    hasPersonEntered = false;
    
    // --- MỚI: Tắt đèn LED khi đóng cổng ---
    digitalWrite(ledPin, LOW);
    
    Serial.println("COMMAND: Gate Closed");
    publishMessage(topic_log, "Gate Closed", false);
  }
}

// ================= XỬ LÝ GIAO DIỆN WEB (HTML) =================
String getHTML() {
  String html = "<!DOCTYPE html><html><head>";
  html += "<meta name='viewport' content='width=device-width, initial-scale=1'>";
  html += "<meta charset='UTF-8'>";
  html += "<meta http-equiv='refresh' content='5'>"; 
  html += "<style>";
  html += "body { font-family: Arial; text-align: center; margin-top: 50px; background-color: #f4f4f4; }";
  html += ".card { background: white; padding: 20px; margin: auto; max-width: 400px; box-shadow: 0 4px 8px rgba(0,0,0,0.1); border-radius: 10px; }";
  html += "h1 { color: #333; }";
  html += ".status { font-size: 20px; margin: 20px 0; font-weight: bold; }";
  html += ".uid { color: #007BFF; font-size: 18px; margin-bottom: 20px; }";
  html += ".btn { padding: 15px 30px; font-size: 18px; margin: 10px; cursor: pointer; border: none; border-radius: 5px; color: white; width: 80%; }";
  html += ".open { background-color: #28a745; }";
  html += ".close { background-color: #dc3545; }";
  html += "</style></head><body>";
  
  html += "<div class='card'>";
  html += "<h1>Smart Gate Control</h1>";
  
  html += "<div class='status'>Trang thai: <span style='color:" + String(isGateOpen ? "green'>MO (LED ON)" : "red'>DONG (LED OFF)") + "</span></div>";
  html += "<div class='uid'>UID Gan Nhat: <br><b>" + lastUid + "</b></div>";
  
  html += "<a href='/open'><button class='btn open'>MO CONG</button></a>";
  html += "<a href='/close'><button class='btn close'>DONG CONG</button></a>";
  html += "</div>";
  
  html += "</body></html>";
  return html;
}

// --- Các hàm xử lý request từ trình duyệt ---
void handleRoot() {
  server.send(200, "text/html", getHTML());
}

void handleWebOpen() {
  openGate();
  // Kích hoạt rung khi mở qua web
  digitalWrite(vibrationPin, HIGH); 
  isVibrating = true;
  vibrationStartTime = millis();
  
  server.send(200, "text/html", getHTML()); 
}

void handleWebClose() {
  closeGate();
  server.send(200, "text/html", getHTML()); 
}

// ================= SETUP WIFI =================
void setup_wifi() {
  WiFiManager wifiManager;
  wifiManager.setTimeout(180);

  Serial.println("Dang ket noi WiFi hoac tao Access Point...");
  
  if (!wifiManager.autoConnect("SmartGate_Config", "12345678")) {
    Serial.println("Timeout - Resetting...");
    delay(3000);
    ESP.restart();
  }

  Serial.println("\nDa ket noi WiFi!");
  Serial.print("IP WEB SERVER: ");
  Serial.println(WiFi.localIP()); 
}

// ================= CALLBACK MQTT =================
void callback(char* topic, byte* payload, unsigned int length) {
  String message = "";
  for (int i = 0; i < length; i++) message += (char)payload[i];
  
  Serial.print("MQTT Received ["); Serial.print(topic); Serial.print("]: "); Serial.println(message);

  if (String(topic) == topic_control) {
    if (message == "OPEN") {
      openGate();
      digitalWrite(vibrationPin, HIGH);
      isVibrating = true;
      vibrationStartTime = millis();
    } 
    else if (message == "CLOSE") closeGate();
  }
}

void publishMessage(const char* topic, String payload, boolean retained) {
  if (client.connected()) {
    client.publish(topic, payload.c_str(), retained);
  }
}

void reconnect() {
  if (WiFi.status() != WL_CONNECTED) return;
  if (!client.connected()) {
    String clientID = "ESP32Client-" + String(random(0xffff), HEX);
    if (client.connect(clientID.c_str(), mqtt_username, mqtt_password)) {
      Serial.println("MQTT Connected");
      publishMessage(topic_log, "System Online", false);
      client.subscribe(topic_control);
    }
  }
}

// ================= SETUP =================
void setup() {
  Serial.begin(115200);
  while (!Serial) delay(1);

  // --- Cấu hình chân ---
  pinMode(vibrationPin, OUTPUT);
  digitalWrite(vibrationPin, LOW);
  
  pinMode(ledPin, OUTPUT); // --- MỚI: Setup chân LED ---
  digitalWrite(ledPin, LOW);
  
  pinMode(irPin, INPUT);

  myServo.attach(servoPin);
  myServo.write(0); 

  // 1. Kết nối WiFi
  setup_wifi(); 

  // 2. Khởi chạy Web Server
  server.on("/", handleRoot);      
  server.on("/open", handleWebOpen); 
  server.on("/close", handleWebClose); 
  server.begin();
  Serial.println("Web Server da khoi dong!");

  // 3. Cấu hình MQTT & RFID
  espClient.setInsecure(); 
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback); 

  mfrc522.PCD_Init();
  Serial.println(F("HE THONG SAN SANG..."));
}

// ================= LOOP =================
void loop() {
  // 1. Duy trì WiFi & MQTT
  if (WiFi.status() == WL_CONNECTED) {
    server.handleClient();
    if (!client.connected()) reconnect();
    client.loop();
  }

  unsigned long currentMillis = millis();

  // 2. Xử lý Rung (Chỉ rung một lúc rồi tắt)
  if (isVibrating && (currentMillis - vibrationStartTime >= VIBRATION_DURATION)) {
    digitalWrite(vibrationPin, LOW);
    isVibrating = false;
  }

  // 3. Xử lý Cổng Tự động (IR)
  if (isGateOpen) {
    int irStatus = digitalRead(irPin); 

    if (irStatus == LOW) {
      if (!hasPersonEntered) {
        hasPersonEntered = true;
      }
      gateOpenTime = currentMillis; 
    }

    if (hasPersonEntered && irStatus == HIGH) {
      delay(500); 
      closeGate(); // Đèn LED sẽ tắt trong hàm closeGate()
      return; 
    }
    
    if (currentMillis - gateOpenTime > SAFETY_TIMEOUT) {
       closeGate(); // Đèn LED sẽ tắt trong hàm closeGate()
       return;
    }
    return; 
  }

  // 4. QUÉT THẺ RFID
  if (!mfrc522.PICC_IsNewCardPresent()) return;
  if (!mfrc522.PICC_ReadCardSerial()) return;

  Serial.println("🔑 Phat hien the!");
  String uidStr = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    if (mfrc522.uid.uidByte[i] < 0x10) uidStr += "0";
    uidStr += String(mfrc522.uid.uidByte[i], HEX);
    if (i < mfrc522.uid.size - 1) uidStr += " ";
  }
  uidStr.toUpperCase();
  
  lastUid = uidStr; 
  Serial.println("UID Tag: " + uidStr);
  publishMessage(topic_rfid, uidStr, false);

  openGate(); // --- Đèn LED sẽ bật trong hàm openGate() ---
  
  digitalWrite(vibrationPin, HIGH);
  isVibrating = true;
  vibrationStartTime = currentMillis;

  mfrc522.PICC_HaltA();
  mfrc522.PCD_StopCrypto1();
}