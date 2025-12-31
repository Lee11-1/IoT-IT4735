import mqtt from 'mqtt';
import { API_BASE_URL, API_ENDPOINTS } from '../config/api'
import { getToken } from './auth';
const getAuthHeaders = () => {
  const token = getToken()   
  if (!token) {
    console.error("!!! CẢNH BÁO: Không tìm thấy Token. Request sẽ bị từ chối (401). Hãy Đăng nhập lại!");
  }
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : '',
  };
};

export const connectMQTT = (topics: string[], onMessage: (topic: string, message: string) => void) => {
  const host = '76bf78e5731240cbb090e3284089c085.s1.eu.hivemq.cloud';
  const options = {
    port: 8884,
    protocol: 'wss' as const,
    username: 'carController',
    password: 'Khaito4224!',
    clientId: `web_${Math.random().toString(16).slice(3)}`,
  };

  const client = mqtt.connect(`wss://${host}:${options.port}/mqtt`, options);

  client.on('connect', () => {
    console.log('Frontend connected to MQTT');
    topics.forEach(t => client.subscribe(t));
  });

  client.on('message', (topic, message) => {
    onMessage(topic, message.toString());
  });

  return client;
};


export const openDoor = async (assignmentId: string) => {
  const res = await fetch(
    `${API_BASE_URL}${API_ENDPOINTS.DOOR.OPEN}/${assignmentId}`,
    {
      method: 'GET',
      headers: getAuthHeaders(),
    }
  );

  if (!res.ok) {
    throw new Error('Open door failed');
  }

  return res.json();
};

export const closeDoor = async (assignmentId: string) => {
  const res = await fetch(
    `${API_BASE_URL}${API_ENDPOINTS.DOOR.CLOSE}/${assignmentId}`,
    {
      method: 'GET',
      headers: getAuthHeaders(),
    }
  );

  if (!res.ok) {
    throw new Error('Open door failed');
  }

  return res.json();
};

export const approve = async (assignmentId: string) => {
  const res = await fetch(
    `${API_BASE_URL}${API_ENDPOINTS.DOOR.APPROVE}/${assignmentId}`,
    {
      method: 'GET',
      headers: getAuthHeaders(),
    }
  );

  if (!res.ok) {
    throw new Error('Open door failed');
  }

  return res.json();
};
