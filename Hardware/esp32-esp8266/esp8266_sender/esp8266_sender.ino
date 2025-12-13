/*
  ESP8266 Sender - RFID Reader
*/
#include <espnow.h>
#include <ESP8266WiFi.h>

// Thư viện MFRC522v2 (Như mẫu bạn cung cấp)
#include <MFRC522v2.h>
#include <MFRC522DriverSPI.h>
#include <MFRC522DriverPinSimple.h>
#include <MFRC522Debug.h>

// --- CẤU HÌNH PHẦN CỨNG RFID ---
// GPIO 15 (D8 trên NodeMCU) làm chân SS (SDA)
MFRC522DriverPinSimple ss_pin(15); 
MFRC522DriverSPI driver{ss_pin}; 
MFRC522 mfrc522{driver};

// --- CẤU HÌNH ESP-NOW ---
// ĐỊA CHỈ MAC CỦA ESP32 RECEIVER (Thay thế bằng địa chỉ thật)
uint8_t broadcastAddress[] = {0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF};

// Wifi SSID (Để ESP8266 tìm đúng channel của ESP32)
constexpr char WIFI_SSID[] = "TP-Link_847E";

// ID của bo mạch này
#define BOARD_ID 1

// Cấu trúc dữ liệu gửi đi (Phải khớp với Receiver)
typedef struct struct_message {
    int id;
    char uid[32]; // Chuỗi UID
    unsigned int readingId;
} struct_message;

struct_message myData;
unsigned int readingId = 0;

// Hàm tìm channel của Wifi Receiver
int32_t getWiFiChannel(const char *ssid) {
  if (int32_t n = WiFi.scanNetworks()) {
    for (uint8_t i=0; i<n; i++) {
      if (!strcmp(ssid, WiFi.SSID(i).c_str())) {
        return WiFi.channel(i);
      }
    }
  }
  return 0;
}

// Callback gửi dữ liệu
void OnDataSent(uint8_t *mac_addr, uint8_t sendStatus) {
  Serial.print("Last Packet Send Status: ");
  Serial.println(sendStatus == 0 ? "Delivery Success" : "Delivery Fail");
}

void setup() {
  Serial.begin(115200);
  
  // 1. Khởi động RFID
  mfrc522.PCD_Init();
  MFRC522Debug::PCD_DumpVersionToSerial(mfrc522, Serial);
  Serial.println(F("Scan PICC to see UID..."));

  // 2. Cấu hình Wifi Station để dùng ESP-NOW
  WiFi.mode(WIFI_STA);
  
  // Tự động tìm Channel khớp với Router/ESP32
  int32_t channel = getWiFiChannel(WIFI_SSID);
  if (channel > 0) {
    wifi_promiscuous_enable(1);
    wifi_set_channel(channel);
    wifi_promiscuous_enable(0);
    Serial.print("WiFi Channel set to: ");
    Serial.println(channel);
  } else {
    Serial.println("Wifi not found, using default channel 1");
  }

  // 3. Khởi động ESP-NOW
  if (esp_now_init() != 0) {
    Serial.println("Error initializing ESP-NOW");
    return;
  }
  esp_now_set_self_role(ESP_NOW_ROLE_CONTROLLER);
  esp_now_register_send_cb(OnDataSent);
  esp_now_add_peer(broadcastAddress, ESP_NOW_ROLE_SLAVE, 1, NULL, 0);
}

void loop() {
  // --- XỬ LÝ RFID ---
  // Nếu không có thẻ mới thì thoát loop
  if (!mfrc522.PICC_IsNewCardPresent()) {
    return;
  }
  // Nếu không đọc được serial thẻ thì thoát
  if (!mfrc522.PICC_ReadCardSerial()) {
    return;
  }

  // Chuyển đổi UID sang chuỗi String Hex
  String uidString = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    if (mfrc522.uid.uidByte[i] < 0x10) {
      uidString += "0";
    }
    uidString += String(mfrc522.uid.uidByte[i], HEX);
  }
  uidString.toUpperCase(); // Chuyển thành chữ hoa cho đẹp

  Serial.print("New Card Detected: ");
  Serial.println(uidString);

  // --- GỬI DỮ LIỆU QUA ESP-NOW ---
  myData.id = BOARD_ID;
  myData.readingId = readingId++;
  // Copy chuỗi String vào mảng char trong struct
  uidString.toCharArray(myData.uid, 32);

  esp_now_send(broadcastAddress, (uint8_t *) &myData, sizeof(myData));

  // Tạm dừng một chút để không gửi lặp liên tục cùng 1 thẻ quá nhanh
  // Dừng thẻ hiện tại
  mfrc522.PICC_HaltA();
  mfrc522.PCD_StopCrypto1();
  delay(1000); 
}