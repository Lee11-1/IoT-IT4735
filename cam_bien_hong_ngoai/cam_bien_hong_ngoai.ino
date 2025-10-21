#define IR_SENSOR 15   // chân tín hiệu OUT của cảm biến

void setup() {
  Serial.begin(115200);
  pinMode(IR_SENSOR, INPUT);
}

void loop() {
  int value = digitalRead(IR_SENSOR);
  
  if (value == LOW) { // LOW = có vật cản
    Serial.println("🚗 Có vật cản phát hiện!");
  } else {
    Serial.println("✅ Không có vật cản");
  }
  
  delay(500);
}
