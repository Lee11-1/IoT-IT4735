#include <WiFi.h> // Thay đổi: Dùng thư viện WiFi của ESP32
#include <WiFiClientSecure.h>
#include <PubSubClient.h>

//----Thay đổi thành thông tin của bạn---------------
const char* ssid = "TP-Link_847E";     // Wifi connect
const char* password = "39926227";  // Password

const char* mqtt_server = "76bf78e5731240cbb090e3284089c085.s1.eu.hivemq.cloud";
const int mqtt_port = 8883;
const char* mqtt_username = "carController"; // User
const char* mqtt_password = "Khaito4224!"; // Password
//--------------------------------------------------

WiFiClientSecure espClient;
PubSubClient client(espClient);

unsigned long lastMsg = 0; // Để định thời gian gửi tin nhắn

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
  Serial.println("");
  Serial.println("WiFi connected");
  Serial.println("IP address: ");
  Serial.println(WiFi.localIP());
}

//-----Callback rỗng (không cần thiết khi chỉ gửi)-----
void callback(char* topic, byte* payload, unsigned int length) {
  // Để trống vì chúng ta không nhận tin nhắn
}

//------------Connect to MQTT Broker-----------------------------
void reconnect() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    // Tạo Client ID ngẫu nhiên
    String clientID =  "ESP32Client-";
    clientID += String(random(0xffff), HEX);
    if (client.connect(clientID.c_str(), mqtt_username, mqtt_password)) {
      Serial.println("connected");
      // Không cần subscribe vì chúng ta chỉ gửi
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" try again in 5 seconds");
      delay(5000);
    }
  }
}

//-----Method for Publishing MQTT Messages---------
void publishMessage(const char* topic, String payload, boolean retained) {
  if (client.publish(topic, payload.c_str(), retained))
    Serial.println("Message published [" + String(topic) + "]: " + payload);
}

void setup() {
  Serial.begin(115200);
  while (!Serial) delay(1);

  // Khởi tạo WiFi và MQTT
  setup_wifi();
  espClient.setInsecure(); // Cần thiết cho HiveMQ mà không cần certificate
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback); // Đặt callback rỗng
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  // Gửi tin nhắn "hello" mỗi 5 giây
  unsigned long now = millis();
  if (now - lastMsg > 5000) {
    lastMsg = now;
    
    // Gửi tin nhắn MQTT đến topic "esp32/hello"
    publishMessage("esp32/hello", "hello", false);
  }
}