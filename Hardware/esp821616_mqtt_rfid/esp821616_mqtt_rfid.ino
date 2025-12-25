#include <ESP8266WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>

//--- Thư viện RFID (MFRC522v2) ---
#include <MFRC522v2.h>
#include <MFRC522DriverSPI.h>
#include <MFRC522DriverPinSimple.h>
#include <MFRC522Debug.h>

//---- Thông tin mạng và MQTT ---------------
const char* ssid = "TP-Link_847E";      // Wifi connect
const char* password = "39926227";      // Password

const char* mqtt_server = "76bf78e5731240cbb090e3284089c085.s1.eu.hivemq.cloud";
const int mqtt_port = 8883;
const char* mqtt_username = "carController"; // User
const char* mqtt_password = "Khaito4224!";   // Password

//---- Cấu hình RFID ------------------------
// GPIO 15 thường là chân D8 trên NodeMCU/Wemos D1 Mini
MFRC522DriverPinSimple ss_pin(15); 

MFRC522DriverSPI driver{ss_pin}; // Tạo driver SPI
MFRC522 mfrc522{driver};         // Tạo instance MFRC522

//---- Cấu hình MQTT Client -----------------
WiFiClientSecure espClient;
PubSubClient client(espClient);

void setup_wifi() {
  delay(10);
  Serial.println();
  Serial.print("Connecting to ");
  Serial.println(ssid);
  
  WiFi.mode(WIFI_STA); 
  WiFi.begin(ssid, password);
  
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("");
  Serial.println("WiFi connected");
  Serial.println("IP address: ");
  Serial.println(WiFi.localIP());
}

void callback(char* topic, byte* payload, unsigned int length) {
  // Callback rỗng vì chỉ gửi dữ liệu đi
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    String clientID = "ESP8266Client-";
    clientID += String(random(0xffff), HEX);
    
    if (client.connect(clientID.c_str(), mqtt_username, mqtt_password)) {
      Serial.println("connected");
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" try again in 5 seconds");
      delay(5000);
    }
  }
}

void publishMessage(const char* topic, String payload, boolean retained) {
  if (client.publish(topic, payload.c_str(), retained)) {
    Serial.println("Message published [" + String(topic) + "]: " + payload);
  } else {
    Serial.println("Message failed to publish");
  }
}

void setup() {
  Serial.begin(115200);
  while (!Serial) delay(1);

  // 1. Khởi tạo WiFi
  setup_wifi();
  
  // 2. Cấu hình bảo mật cho HiveMQ (Bỏ qua check cert)
  espClient.setInsecure(); 
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);

  // 3. Khởi tạo RFID
  mfrc522.PCD_Init();    
  Serial.println(F("Scan PICC to see UID and send to MQTT..."));
  // In thông tin version để debug nếu cần
  // MFRC522Debug::PCD_DumpVersionToSerial(mfrc522, Serial); 
}

void loop() {
  // Đảm bảo luôn kết nối MQTT
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  // --- Phần xử lý RFID ---
  // Nếu không có thẻ mới -> quay lại đầu vòng lặp
  if (!mfrc522.PICC_IsNewCardPresent()) {
    return;
  }

  // Nếu không đọc được thẻ -> quay lại đầu vòng lặp
  if (!mfrc522.PICC_ReadCardSerial()) {
    return;
  }

  // --- Xử lý dữ liệu thẻ ---
  Serial.print("Card UID tag: ");
  String uidString = "";
  
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    if (mfrc522.uid.uidByte[i] < 0x10) {
      uidString += "0"; 
    }
    uidString += String(mfrc522.uid.uidByte[i], HEX);
  }
  
  // In ra Serial để kiểm tra
  Serial.println(uidString);

  // Gửi lên MQTT
  // Topic: esp8266/rfid
  publishMessage("esp8266/rfid/out", uidString, false);

  // --- QUAN TRỌNG ---
  // Ngưng đọc thẻ hiện tại để tránh gửi liên tục 1 mã thẻ hàng trăm lần
  // Bạn phải nhấc thẻ ra và đặt lại thì mới đọc tiếp
  mfrc522.PICC_HaltA(); 
  mfrc522.PCD_StopCrypto1();
}