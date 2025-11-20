#include <MFRC522v2.h>
#include <MFRC522DriverSPI.h>
#include <MFRC522DriverPinSimple.h>
#include <MFRC522Debug.h>
#include <ESP32Servo.h>

// --- Cấu hình Chân (Hardware Pins) ---
const int vibrationPin = 2;   // Module Rung (D2)
const int servoPin = 22;      // Servo (D22)
const int ssPin = 5;          // RFID SS (D5)
const int irPin = 4;         // Cảm biến hồng ngoại (D4)

// --- Cấu hình Thời gian (Timers) ---
const unsigned long VIBRATION_DURATION = 200;   // Rung 200ms khi nhận thẻ
const unsigned long SAFETY_TIMEOUT = 10000;     // 10 giây: Nếu không đi qua cũng tự đóng

// --- Biến quản lý trạng thái ---
unsigned long vibrationStartTime = 0;
unsigned long gateOpenTime = 0;

bool isVibrating = false;
bool isGateOpen = false;
bool hasPersonEntered = false; // Cờ kiểm tra: Người đã bước vào vùng cảm biến chưa

Servo myServo;

// Cấu hình RFID
MFRC522DriverPinSimple ss_pin(ssPin);
MFRC522DriverSPI driver{ss_pin};
MFRC522 mfrc522{driver};

void setup() {
  Serial.begin(115200);
  while (!Serial);

  // Cấu hình chân
  pinMode(vibrationPin, OUTPUT);
  digitalWrite(vibrationPin, LOW);
  pinMode(irPin, INPUT); // Cảm biến hồng ngoại

  // Cấu hình Servo
  myServo.attach(servoPin);
  myServo.write(0); // Trạng thái ban đầu: Đóng

  // Khởi tạo RFID
  mfrc522.PCD_Init();
  MFRC522Debug::PCD_DumpVersionToSerial(mfrc522, Serial);
  Serial.println(F("HE THONG SAN SANG: Quet the de mo cua..."));
}

void loop() {
  unsigned long currentMillis = millis();

  // --- 1. XỬ LÝ RUNG (NON-BLOCKING) ---
  // Tắt rung sau thời gian quy định mà không dùng delay()
  if (isVibrating && (currentMillis - vibrationStartTime >= VIBRATION_DURATION)) {
    digitalWrite(vibrationPin, LOW);
    isVibrating = false;
  }

  // --- 2. XỬ LÝ CỔNG TỰ ĐỘNG ---
  if (isGateOpen) {
    // Đọc trạng thái cảm biến hồng ngoại (LOW = Có vật cản/người)
    int irStatus = digitalRead(irPin);

    // A. Phát hiện người bước vào
    if (irStatus == LOW) {
      if (!hasPersonEntered) {
        Serial.println("🚶 Phat hien nguoi dang di qua...");
        hasPersonEntered = true; // Đánh dấu là có người đã vào
      }
      // Reset thời gian timeout để cửa không đóng khi người đang đứng chắn
      gateOpenTime = currentMillis; 
    }

    // B. Người đã đi qua xong (Đã vào VÀ bây giờ cảm biến không thấy nữa)
    if (hasPersonEntered && irStatus == HIGH) {
      // Thêm một khoảng delay nhỏ (debounce) để chắc chắn người đã đi qua hẳn
      // Tuy nhiên để code mượt ta sẽ đóng luôn hoặc chờ 0.5s
      delay(500); // Chờ xíu cho an toàn
      Serial.println("✅ Nguoi da đi qua -> Dong cua.");
      closeGate();
      return; // Kết thúc vòng lặp hiện tại
    }


    // Khi cửa đang mở, không quét thẻ mới để tránh nhiễu
    return; 
  }

  // --- 3. QUÉT THẺ RFID (Chỉ khi cửa đang đóng) ---
  // Kiểm tra xem có thẻ mới không
  if (!mfrc522.PICC_IsNewCardPresent()) return;
  if (!mfrc522.PICC_ReadCardSerial()) return;

  // --- 4. KHI PHÁT HIỆN THẺ HỢP LỆ ---
  Serial.println("🔑 The hop le! Mo cua ngay lap tuc.");
  
  // Mở Cổng
  openGate();

  // Kích hoạt Rung
  digitalWrite(vibrationPin, HIGH);
  isVibrating = true;
  vibrationStartTime = currentMillis;

  // In UID thẻ (Tùy chọn)
  Serial.print("UID: ");
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    Serial.print(mfrc522.uid.uidByte[i] < 0x10 ? " 0" : " ");
    Serial.print(mfrc522.uid.uidByte[i], HEX);
  }
  Serial.println();

  // Ngừng giao tiếp thẻ hiện tại
  mfrc522.PICC_HaltA(); 
  mfrc522.PCD_StopCrypto1();
}

// Hàm hỗ trợ mở cửa
void openGate() {
  myServo.write(90);   // Góc mở 90 độ
  isGateOpen = true;
  hasPersonEntered = false; // Reset trạng thái người đi qua
  gateOpenTime = millis();  // Ghi lại thời gian mở để tính timeout
}

// Hàm hỗ trợ đóng cửa
void closeGate() {
  myServo.write(0);    // Góc đóng 0 độ
  isGateOpen = false;
  hasPersonEntered = false;
}