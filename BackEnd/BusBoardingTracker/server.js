const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const userRoutes = require('./routes/userRoutes');
const busRoutes = require('./routes/busRoutes');
const passengerRoutes = require('./routes/passengerRoutes');
const deviceRoutes = require('./routes/deviceRoutes');
const {mqttController, openDoor, closeDoor,approvedDevice} = require('./utils/MQTT')
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors()); // Cho phép gọi API từ bên ngoài (Frontend)
app.use(bodyParser.json());

//MQTT
mqttController();
app.use('/mqtt/door/close/:assignment_id', closeDoor);
app.use('/mqtt/door/open/:assignment_id', openDoor);
app.use('/mqtt/device/approve/:iot_device_id', approvedDevice);

// Routes
app.use('/api/users', userRoutes);
app.use('/api/transport', busRoutes);
app.use('/api/passengers', passengerRoutes);
app.use('/api/devices', deviceRoutes);

// Root route
app.get('/', (req, res) => {
    res.send('Hệ thống Quản lý Người dùng đang chạy!');
}); 

app.listen(PORT, () => {
  console.log(`\n=============================================`);
  console.log(`🚀 Server đang chạy tại: http://localhost:${PORT}`);
  console.log(`=============================================\n`);
});