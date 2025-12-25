import mqtt from 'mqtt';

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
    console.log('✅ Frontend connected to MQTT');
    topics.forEach(t => client.subscribe(t));
  });

  client.on('message', (topic, message) => {
    onMessage(topic, message.toString());
  });

  return client;
};