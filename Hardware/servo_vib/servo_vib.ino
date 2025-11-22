#include <ESP32Servo.h>

#define SERVOPIN 2
#define IR_VIB 4

Servo servo1;

void setup() {

  Serial.begin(115200);
  servo1.attach(SERVOPIN);
  pinMode(IR_VIB, OUTPUT);
}

void loop() {
  digitalWrite(IR_VIB, HIGH);
  for(int posDegrees = 0; posDegrees <= 180; posDegrees++) {
    servo1.write(posDegrees);
    Serial.println(posDegrees);
    delay(20);
  }

  for(int posDegrees = 180; posDegrees >= 0; posDegrees--) {
    servo1.write(posDegrees);
    Serial.println(posDegrees);
    delay(20);
  }
}