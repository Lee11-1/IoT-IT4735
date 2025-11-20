#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <MFRC522v2.h>
#include <MFRC522DriverSPI.h>
#include <MFRC522DriverPinSimple.h>
#include <MFRC522Debug.h>
#include <ESP32Servo.h>

// --- THƯ VIỆN LCD & WEB CONFIG ---
#include <Wire.h> 
#include <LiquidCrystal_I2C.h> // Cài thư viện "LiquidCrystal I2C"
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
const char* topic_message = "esp32/message"; 

WiFiClientSecure espClient;
PubSubClient client(espClient);

// ================= CẤU HÌNH LCD (THAY ĐỔI CHÂN Ở ĐÂY) =================
// Địa chỉ thường là 0x27 hoặc 0x3F. Kích thước 16 cột, 2 dòng
LiquidCrystal_I2C lcd(0x27, 16, 2);

// Định nghĩa chân I2C tùy chỉnh
const int lcdSdaPin = 25; // Chân SDA mới
const int lcdSclPin = 27; // Chân SCL mới

// ================= CẤU HÌNH WEB SERVER =================
WebServer server(80); 
String lastUid = "Chua co"; 

// ================= CẤU HÌNH PHẦN CỨNG =================
const int servoPin = 13;      // Servo giữ nguyên ở D13
const int vibrationPin = 2;   
const int ledPin = 15;        
const int ssPin = 5;          
const int irPin = 4;          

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
void showLCD(String line1, String line2);

// ================= HÀM HIỂN THỊ LCD NHANH =================
void showLCD(String line1, String line2) {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(line1);
  lcd.setCursor(0, 1);
  lcd.print(line2);
}

// ================= CÁC HÀM ĐIỀU KHIỂN CỔNG =================
void openGate() {
  if (!isGateOpen) { 
    myServo.write(90);   
    isGateOpen = true;
    hasPersonEntered = false; 
    gateOpenTime = millis();
    
    digitalWrite(ledPin, HIGH); 
    showLCD("Trang thai:", ">> CUA MO <<");
    
    Serial.println("COMMAND: Gate Opened");
    publishMessage(topic_log, "Gate Opened", false);
  }
}

void closeGate() {
  if (isGateOpen) { 
    myServo.write(0);    
    isGateOpen = false;
    hasPersonEntered = false;
    
    digitalWrite(ledPin, LOW);
    showLCD("Trang thai:", "CUA DONG");
    
    Serial.println("COMMAND: Gate Closed");
    publishMessage(topic_log, "Gate Closed", false);
  }
}

// ================= XỬ LÝ GIAO DIỆN WEB =================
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
  html += "<div class='status'>Trang thai: <span style='color:" + String(isGateOpen ? "green'>MO" : "red'>DONG") + "</span></div>";
  html += "<div class='uid'>UID Gan Nhat: <br><b>" + lastUid + "</b></div>";
  html += "<a href='/open'><button class='btn open'>MO CONG</button></a>";
  html += "<a href='/close'><button class='btn close'>DONG CONG</button></a>";
  html += "</div></body></html>";
  return html;
}

void handleRoot() { server.send(200, "text/html", getHTML()); }

void handleWebOpen() {
  openGate();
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

  showLCD("Dang ket noi...", "WiFi/AP Mode"); 

  Serial.println("Dang ket noi WiFi hoac tao Access Point...");
  if (!wifiManager.autoConnect("SmartGate_Config", "12345678")) {
    Serial.println("Timeout - Resetting...");
    showLCD("Loi WiFi", "Resetting...");
    delay(3000);
    ESP.restart();
  }

  Serial.println("\nDa ket noi WiFi!");
  Serial.print("IP: "); Serial.println(WiFi.localIP());
  
  // Hiển thị IP lên LCD
  lcd.clear();
  lcd.setCursor(0,0); lcd.print("WiFi OK! IP:");
  lcd.setCursor(0,1); lcd.print(WiFi.localIP());
  delay(3000); 
}

// ================= CALLBACK MQTT =================
void callback(char* topic, byte* payload, unsigned int length) {
  String message = "";
  for (int i = 0; i < length; i++) message += (char)payload[i];
  
  Serial.print("MQTT ["); Serial.print(topic); Serial.print("]: "); Serial.println(message);

  if (String(topic) == topic_control) {
    if (message == "OPEN") {
      openGate();
      digitalWrite(vibrationPin, HIGH);
      isVibrating = true;
      vibrationStartTime = millis();
    } 
    else if (message == "CLOSE") handleWebClose();
  }
  
  if (String(topic) == topic_message) {
    showLCD("Tin Nhan MQTT:", message);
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
      client.subscribe(topic_message); 
    }
  }
}

// ================= SETUP =================
void setup() {
  Serial.begin(115200);
  
  pinMode(vibrationPin, OUTPUT); digitalWrite(vibrationPin, LOW);
  pinMode(ledPin, OUTPUT); digitalWrite(ledPin, LOW);
  pinMode(irPin, INPUT);

  myServo.attach(servoPin);
  myServo.write(0); 

  // --- SETUP LCD VỚI CHÂN TÙY CHỈNH ---
  Wire.begin(lcdSdaPin, lcdSclPin); // Cấu hình chân SDA=25, SCL=27
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0,0);
  lcd.print("Smart Gate");
  lcd.setCursor(0,1);
  lcd.print("Starting...");
  delay(2000);

  setup_wifi(); 

  server.on("/", handleRoot);      
  server.on("/open", handleWebOpen); 
  server.on("/close", handleWebClose); 
  server.begin();

  espClient.setInsecure(); 
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback); 
  mfrc522.PCD_Init();
  
  showLCD("Trang thai:", "CUA DONG");
}

// ================= LOOP =================
void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    server.handleClient();
    if (!client.connected()) reconnect();
    client.loop();
  }

  unsigned long currentMillis = millis();

  if (isVibrating && (currentMillis - vibrationStartTime >= VIBRATION_DURATION)) {
    digitalWrite(vibrationPin, LOW);
    isVibrating = false;
  }

  if (isGateOpen) {
    int irStatus = digitalRead(irPin); 
    if (irStatus == LOW) {
      if (!hasPersonEntered) hasPersonEntered = true;
      gateOpenTime = currentMillis; 
    }
    if (hasPersonEntered && irStatus == HIGH) {
      delay(500); 
      handleWebClose();
      return; 
    }
    if (currentMillis - gateOpenTime > SAFETY_TIMEOUT) {
       handleWebClose();
       return;
    }
    return; 
  }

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
  publishMessage(topic_rfid, uidStr, false);

  showLCD("The hop le:", uidStr);
  delay(1000); 

  handleWebOpen(); 
  digitalWrite(vibrationPin, HIGH);
  isVibrating = true;
  vibrationStartTime = currentMillis;

  mfrc522.PICC_HaltA();
  mfrc522.PCD_StopCrypto1();
}