var mqtt = require('mqtt');
const pool = require('../config/db');

const findActiveAssignment = async (iotDeviceId) => {
    const query = `
        SELECT 
            a.id AS assignment_id,
            b.id AS bus_id
        FROM buses b
        LEFT JOIN assignments a 
            ON b.id = a.bus_id
            AND a.status = 'in_progress'
        WHERE b.iot_device_id = $1
    `;
    const result = await pool.query(query, [iotDeviceId]);
    return result.rows[0];
};

const mqttController = () => {
  // MQTT connection options
  var options = {
    host: '76bf78e5731240cbb090e3284089c085.s1.eu.hivemq.cloud',
    port: 8883,
    protocol: 'mqtts',
    username: 'carController',
    password: 'Khaito4224!',
    reconnectPeriod: 5000, // Reconnect sau 5 giây
    keepalive: 30,
    connectTimeout: 10000, // Timeout 10 giây
    rejectUnauthorized: true
  }

  // Initialize the MQTT client
  var client = mqtt.connect(options);

  // Setup the callbacks
  client.on('connect', async function () {
    console.log('-> Đã kết nối thành công tới MQTT Broker');

    try {
            // Subscribe tất cả các thiết bị có trong bảng buses [cite: 4]
            const res = await pool.query('SELECT iot_device_id FROM buses WHERE iot_device_id IS NOT NULL');
            res.rows.forEach(bus => {
                const topicOut = `${bus.iot_device_id}/rfid/out`;
                client.subscribe(topicOut);
                console.log(`Subscribed: ${topicOut}`);
                const topicIn = `${bus.iot_device_id}/rfid/in`;
                client.subscribe(topicIn);
                console.log(`Subscribed: ${topicIn}`);
            });
        } catch (err) {
            console.error('Error subscribing to topics:', err);
        }
    client.subscribe(`admin/request`);
    console.log(`Subscribed: admin/request`);
  });

  client.on('message', async (topic, message) => {
    if (topic === 'admin/request') {
        const request = message.toString().trim();
        console.log(`[MQTT] Nhận yêu cầu từ admin: ${request}`);
        return;
    }
        const card_uid = message.toString().trim();
        const iot_device_id = topic.split('/')[0]; // Lấy iot_device_id từ topic
        const determineEventType = topic.split('/')[2]; // in hoặc out
        console.log(`[MQTT] Xe ${iot_device_id} nhận thẻ: ${card_uid}`);

        try {
            // 1. Tìm thông tin xe và ca trực [cite: 7, 8]
            const busInfo = await findActiveAssignment(iot_device_id);
            if (!busInfo) {
                console.error(`Cảnh báo: Không tìm thấy xe hoặc thiết bị ${iot_device_id} chưa kích hoạt.`);
                return;
            }

            const { bus_id, assignment_id } = busInfo;

            // 2. Tự động xác định Check-in hay Check-out 
            const event_type = (determineEventType === 'in') ? "check-in" : "check-out";

            // 3. Lưu vào bảng passenger_logs 
            const insertQuery = `
                INSERT INTO passenger_logs (
                    bus_id, assignment_id, card_uid, event_type, is_synced
                ) VALUES ($1, $2, $3, $4, $5)
            `;
            await pool.query(insertQuery, [
                bus_id, 
                assignment_id || null, 
                card_uid, 
                event_type, 
                false // is_synced = false vì đây là dữ liệu realtime
            ]);

            console.log(`-> Đã lưu thành công: ${card_uid} | ${event_type} | Bus: ${bus_id}`);

        } catch (err) {
            console.error('Lỗi khi lưu log từ MQTT:', err);
        }
    });

  client.on('error', function (error) {
    console.log('MQTT Error:', error);
    if (error.code === 'ECONNRESET') {
      console.error('❌ Kết nối bị reset - Hệ thống sẽ tự động kết nối lại...');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('❌ Broker từ chối kết nối - Kiểm tra username/password');
    } else if (error.code === 'ETIMEDOUT') {
      console.error('❌ Timeout kết nối - Kiểm tra mạng hoặc broker');
    } else {
      console.error('❌ Lỗi MQTT khác:', error.message);
    }
  });

  client.on('disconnect', function () {
    console.log('⚠️  Đã ngắt kết nối MQTT');
  });

  client.on('reconnect', function () {
    console.log('🔄 Đang cố gắng kết nối lại...');
  });

  client.on('offline', function () {
    console.log('📴 MQTT Client offline');
  });

  
}

const openDoor = async (req, res) =>{
  const { assignment_id } = req.params;
  var options = {
    host: '76bf78e5731240cbb090e3284089c085.s1.eu.hivemq.cloud',
    port: 8883,
    protocol: 'mqtts',
    username: 'carController',
    password: 'Khaito4224!'
  } 
  var client = mqtt.connect(options);

  client.on('connect', function () {
    console.log('Opened door');
    client.publish(`${assignment_id}/control`, 'OPEN');
    client.end();
  });
}
const closeDoor = async (req, res) =>{
  const { assignment_id } = req.params;
  var options = {
    host: '76bf78e5731240cbb090e3284089c085.s1.eu.hivemq.cloud',
    port: 8883,
    protocol: 'mqtts',
    username: 'carController',
    password: 'Khaito4224!'
  } 
  var client = mqtt.connect(options);

  client.on('connect', function () {
    console.log('Closed door');
    client.publish(`${assignment_id}/control`, 'CLOSE');
    client.end();
  });
}

const approvedDevice = async (req, res) => {
  const { iot_device_id } = req.params;
  var options = {
    host: '76bf78e5731240cbb090e3284089c085.s1.eu.hivemq.cloud',
    port: 8883,
    protocol: 'mqtts',
    username: 'carController',
    password: 'Khaito4224!'
  } 
  var client = mqtt.connect(options);
  client.on('connect', function () {
    console.log('approvedDevice');
    client.publish(`admin/approve`, `${iot_device_id}`);
    client.end();
  });
}
module.exports = {mqttController, openDoor, closeDoor,approvedDevice};