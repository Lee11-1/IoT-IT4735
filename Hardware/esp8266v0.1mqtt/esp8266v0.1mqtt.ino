#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <EEPROM.h>
#include <WiFiManager.h> 

// ================= CẤU HÌNH PHẦN CỨNG =================
#define RST_PIN  0  // D3 trên NodeMCU
#define SS_PIN   15 // D8 trên NodeMCU

MFRC522 mfrc522(SS_PIN, RST_PIN);

// ================= CẤU HÌNH SERVER =================
const char* mqtt_server_host = "76bf78e5731240cbb090e3284089c085.s1.eu.hivemq.cloud";
const int mqtt_port = 8883;

// ================= BIẾN TOÀN CỤC =================
char mqtt_user[50] = ""; 
char mqtt_pass[50] = ""; 
char device_id[50] = ""; 

bool isActivated = false;      
bool isWaitingForServer = false; 

const char* topic_admin_request = "admin/request"; 
const char* topic_admin_approve = "admin/approve"; 

WiFiClientSecure espClient;
PubSubClient client(espClient);
ESP8266WebServer server(80); 

String lastUid = "---";

// ================= HÀM HỖ TRỢ EEPROM =================
// Hàm ghi chuỗi vào EEPROM
void writeString(int add, String data) {
  int _size = data.length();
  for (int i = 0; i < _size; i++) {
    EEPROM.write(add + i, data[i]);
  }
  EEPROM.write(add + _size, '\0'); // Ký tự kết thúc
  EEPROM.commit();
}

// Hàm đọc chuỗi từ EEPROM
String readString(int add) {
  char data[50];
  int len = 0;
  unsigned char k;
  k = EEPROM.read(add);
  while (k != '\0' && len < 49) {
    k = EEPROM.read(add + len);
    data[len] = k;
    len++;
  }
  data[len] = '\0';
  return String(data);
}

void saveConfig() {
  EEPROM.write(0, isActivated ? 1 : 0); // Địa chỉ 0: Trạng thái kích hoạt
  writeString(10, String(mqtt_user));   // Địa chỉ 10: User
  writeString(70, String(mqtt_pass));   // Địa chỉ 70: Pass
  writeString(130, String(device_id));  // Địa chỉ 130: Device ID
  EEPROM.commit();
}

void loadConfig() {
  isActivated = (EEPROM.read(0) == 1);
  if (isActivated) {
    readString(10).toCharArray(mqtt_user, 50);
    readString(70).toCharArray(mqtt_pass, 50);
    readString(130).toCharArray(device_id, 50);
  }
}

// ================= HÀM TRỢ GIÚP =================
String getTopic(String suffix) {
  return String(device_id) + "/" + suffix;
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
  html += "</style></head><body><div class='card'><h2>Dang Ky Thiet Bi (ESP8266)</h2>";
  
  if (isWaitingForServer) {
    html += "<h3 style='color:#e67e22'>DANG CHO SERVER DUYET...</h3>";
    html += "<p>Device ID: <b>" + String(device_id) + "</b></p>";
    html += "<p>Gui lenh vao topic: <b>admin/approve</b></p>";
    html += "<script>setTimeout(function(){location.reload()}, 3000);</script>";
  } else {
    html += "<form action='/register' method='POST'>";
    html += "<label>MQTT Username:</label><br><input type='text' name='user' required value='" + String(mqtt_user) + "'><br>";
    html += "<label>MQTT Password:</label><br><input type='password' name='pass' required value='" + String(mqtt_pass) + "'><br>";
    html += "<label>Device ID:</label><br><input type='text' name='devid' placeholder='VD: GATE_01' required><br>";
    html += "<input type='submit' class='btn' value='GUI YEU CAU KICH HOAT'>";
    html += "</form>";
  }
  html += "</div></body></html>";
  return html;
}

String getStatusPage() {
  String html = "<!DOCTYPE html><html><head><meta name='viewport' content='width=device-width, initial-scale=1'><meta http-equiv='refresh' content='5'><style>";
  html += "body{font-family:Arial;text-align:center;margin-top:20px;background:#e8f5e9}.card{background:white;padding:20px;margin:auto;max-width:400px;border-radius:10px;box-shadow:0 4px 8px rgba(0,0,0,0.1)}";
  html += ".btn{padding:10px;margin:10px;border:none;border-radius:5px;color:white;background:#dc3545;cursor:pointer}";
  html += "</style></head><body><div class='card'>";
  html += "<h2>" + String(device_id) + "</h2>";
  html += "<p>Trang thai: <b>DA KICH HOAT</b></p>";
  html += "<p>UID moi nhat: " + lastUid + "</p>";
  html += "<br><a href='/reset'><button class='btn'>RESET CAU HINH</button></a>";
  html += "</div></body></html>";
  return html;
}

// ================= XỬ LÝ WEB SERVER =================
void handleRoot() {
  if (isActivated) {
    server.send(200, "text/html", getStatusPage());
  } else {
    server.send(200, "text/html", getRegisterPage());
  }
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
      server.sendHeader("Location", "/"); server.send(303);
    } else {
      server.send(200, "text/plain", "Ket noi MQTT that bai. Sai User/Pass?");
    }
  } else {
    server.send(400, "text/plain", "Thieu thong tin");
  }
}

void handleReset() {
  EEPROM.write(0, 0); // Hủy kích hoạt
  EEPROM.commit();
  ESP.restart();
}

// ================= MQTT CALLBACK =================
void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String msg = "";
  for (int i = 0; i < length; i++) msg += (char)payload[i];
  Serial.print("Msg tu ["); Serial.print(topic); Serial.print("]: "); Serial.println(msg);

  // LOGIC KÍCH HOẠT
  if (!isActivated && String(topic) == topic_admin_approve) {
    if (msg == String(device_id)) {
      Serial.println("!!! DUOC CHAP NHAN BOI SERVER !!!");
      isActivated = true;
      isWaitingForServer = false;
      saveConfig(); // Lưu vào EEPROM
      
      client.subscribe(getTopic("message").c_str());
      publishMessage(getTopic("log"), "ESP8266 Activated", true);
    }
  }
}

// ================= SETUP =================
void setup() {
  Serial.begin(115200);
  EEPROM.begin(512); // Khởi tạo EEPROM

  // Setup RFID
  SPI.begin();
  mfrc522.PCD_Init();

  // Load Config từ EEPROM
  loadConfig();
  if(isActivated) Serial.println("Thiet bi da kich hoat: " + String(device_id));
  else Serial.println("Chua kich hoat, can vao Web Server.");

  // Setup WiFi
  WiFiManager wifiManager;
  wifiManager.setTimeout(180);
  if (!wifiManager.autoConnect("SmartGate_ESP8266", "12345678")) ESP.restart();
  
  Serial.println("WiFi OK: " + WiFi.localIP().toString());

  // Setup Server
  server.on("/", handleRoot);
  server.on("/register", HTTP_POST, handleRegister);
  server.on("/reset", handleReset);
  server.begin();

  // Setup MQTT
  espClient.setInsecure(); // QUAN TRỌNG CHO ESP8266 + HiveMQ
  client.setServer(mqtt_server_host, mqtt_port);
  client.setCallback(mqttCallback);
}

// ================= LOOP =================
void loop() {
  server.handleClient();

  // LOGIC MQTT
  if (WiFi.status() == WL_CONNECTED) {
    if (!client.connected()) {
      if (strlen(mqtt_user) > 0) {
        static unsigned long lastReconnect = 0;
        if (millis() - lastReconnect > 5000) {
          lastReconnect = millis();
          String cid = (strlen(device_id) > 0) ? String(device_id) : ("Guest-" + String(random(0xffff), HEX));
          cid += "-" + String(random(100)); // Tránh trùng ClientID

          if (client.connect(cid.c_str(), mqtt_user, mqtt_pass)) {
            Serial.println("MQTT Connected");
            if (isActivated) {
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

  // LOGIC RFID (Chỉ chạy khi đã kích hoạt)
  if (!isActivated) return;

  if (!mfrc522.PICC_IsNewCardPresent() || !mfrc522.PICC_ReadCardSerial()) return;

  String uidStr = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
     if(mfrc522.uid.uidByte[i] < 0x10) uidStr += "0";
     uidStr += String(mfrc522.uid.uidByte[i], HEX);
     if (i < mfrc522.uid.size - 1) uidStr += " ";
  }
  uidStr.toUpperCase();
  lastUid = uidStr;

  Serial.println("Phat hien the: " + uidStr);
  
  // Gửi mã thẻ lên MQTT: [DeviceID]/rfid
  publishMessage(getTopic("rfid/out"), uidStr, false);
  
  // Dừng đọc thẻ 1 lúc để tránh gửi liên tục
  mfrc522.PICC_HaltA(); 
  mfrc522.PCD_StopCrypto1();
  delay(1000); 
}