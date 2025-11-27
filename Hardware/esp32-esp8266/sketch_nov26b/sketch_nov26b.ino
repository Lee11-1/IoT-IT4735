/*
  ESP32 Receiver - RFID Dashboard
*/
#include <esp_now.h>
#include <WiFi.h>
#include <ESPAsyncWebServer.h>
#include <AsyncTCP.h>
#include <Arduino_JSON.h>

// --- CẤU HÌNH WIFI ---
const char* ssid = "TP-Link_847E";
const char* password = "39926227";

// --- CẤU TRÚC DỮ LIỆU ---
// Phải khớp hoàn toàn với Sender
typedef struct struct_message {
  int id;
  char uid[32]; // Chuỗi chứa mã thẻ
  unsigned int readingId;
} struct_message;

struct_message incomingReadings;
JSONVar board;

AsyncWebServer server(80);
AsyncEventSource events("/events");

// --- CALLBACK KHI NHẬN DỮ LIỆU (ESP32) ---
void OnDataRecv(const uint8_t * mac_addr, const uint8_t *incomingData, int len) {
  char macStr[18];
  snprintf(macStr, sizeof(macStr), "%02x:%02x:%02x:%02x:%02x:%02x",
           mac_addr[0], mac_addr[1], mac_addr[2], mac_addr[3], mac_addr[4], mac_addr[5]);
  Serial.print("Packet received from: ");
  Serial.println(macStr);

  memcpy(&incomingReadings, incomingData, sizeof(incomingReadings));
  
  // Đóng gói JSON để gửi lên Web
  board["id"] = incomingReadings.id;
  board["uid"] = String(incomingReadings.uid);
  board["readingId"] = String(incomingReadings.readingId);
  
  String jsonString = JSON.stringify(board);
  events.send(jsonString.c_str(), "new_readings", millis());
  
  Serial.printf("Board ID %u \n", incomingReadings.id);
  Serial.printf("UID: %s \n", incomingReadings.uid);
}

// --- GIAO DIỆN WEB (HTML/CSS/JS) ---
const char index_html[] PROGMEM = R"rawliteral(
<!DOCTYPE HTML><html>
<head>
  <title>RFID MONITOR</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="https://use.fontawesome.com/releases/v5.7.2/css/all.css" integrity="sha384-fnmOCqbTlWIlj8LyTjo7mOUStjsKC4pOpQbqyi7RrhN7udi9RwhKkMHpvLbHG9Sr" crossorigin="anonymous">
  <style>
    html {font-family: Arial; display: inline-block; text-align: center;}
    h1 { font-size: 2rem;}
    body { margin: 0; background-color: #f2f2f2;}
    .topnav { overflow: hidden; background-color: #0c6980; color: white; font-size: 1.7rem; padding: 10px;}
    .content { padding: 20px; }
    .card { background-color: white; box-shadow: 2px 2px 12px 1px rgba(140,140,140,.5); padding: 20px; border-radius: 10px;}
    .cards { max-width: 700px; margin: 0 auto; display: grid; grid-gap: 2rem; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }
    .reading { font-size: 2.0rem; font-weight: bold; color: #333; word-wrap: break-word;}
    .timestamp { color: #bebebe; font-size: 1rem; margin-top: 10px;}
    .card-title{ font-size: 1.2rem; font-weight : bold; color: #0c6980; margin-bottom: 15px;}
    .icon-id { color: #e67e22; font-size: 3rem; margin-bottom: 10px;}
  </style>
</head>
<body>
  <div class="topnav">
    <h1>RFID ACCESS LOG</h1>
  </div>
  <div class="content">
    <div class="cards">
      <div class="card">
        <div class="icon-id"><i class="fas fa-id-card"></i></div>
        <p class="card-title">LATEST SCAN - BOARD #1</p>
        <p><span class="reading" id="uid1">WAITING...</span></p>
        <p class="timestamp">Time: <span id="time1">--:--:--</span></p>
        <p class="timestamp">Total Scans: <span id="count1">0</span></p>
      </div>
    </div>
  </div>
<script>
function getDateTime() {
  var currentdate = new Date();
  return currentdate.getHours() + ":" + currentdate.getMinutes() + ":" + currentdate.getSeconds();
}

if (!!window.EventSource) {
 var source = new EventSource('/events');
 
 source.addEventListener('open', function(e) {
  console.log("Events Connected");
 }, false);
 
 source.addEventListener('error', function(e) {
  if (e.target.readyState != EventSource.OPEN) {
    console.log("Events Disconnected");
  }
 }, false);
 
 source.addEventListener('new_readings', function(e) {
  console.log("new_readings", e.data);
  var obj = JSON.parse(e.data);
  
  // Cập nhật giao diện nếu ID là 1
  if(obj.id == 1) {
      document.getElementById("uid1").innerHTML = obj.uid;
      document.getElementById("time1").innerHTML = getDateTime();
      document.getElementById("count1").innerHTML = obj.readingId;
  }
 }, false);
}
</script>
</body></html>)rawliteral";

void setup() {
  Serial.begin(115200);

  // Khởi động WiFi chế độ Station + AP
  WiFi.mode(WIFI_AP_STA);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(1000);
    Serial.println("Connecting to WiFi...");
  }
  Serial.println(WiFi.localIP());

  // Khởi tạo ESP-NOW cho ESP32
  if (esp_now_init() != ESP_OK) {
    Serial.println("Error initializing ESP-NOW");
    return;
  }
  
  // Đăng ký hàm nhận dữ liệu
  esp_now_register_recv_cb(OnDataRecv);

  // Web Server
  server.on("/", HTTP_GET, [](AsyncWebServerRequest *request){
    request->send(200, "text/html", index_html);
  });
   
  events.onConnect([](AsyncEventSourceClient *client){
    if(client->lastId()){
      Serial.printf("Client reconnected! ID: %u\n", client->lastId());
    }
    client->send("hello!", NULL, millis(), 10000);
  });
  server.addHandler(&events);
  server.begin();
}
 
void loop() {
  static unsigned long lastEventTime = millis();
  static const unsigned long EVENT_INTERVAL_MS = 5000;
  if ((millis() - lastEventTime) > EVENT_INTERVAL_MS) {
    events.send("ping", NULL, millis());
    lastEventTime = millis();
  }
}