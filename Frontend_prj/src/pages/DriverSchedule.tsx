import React, { useEffect, useState } from 'react';
import { Card, List, Tag, Button, message, Typography, Tabs, Space } from 'antd';
import {EnvironmentOutlined, CarOutlined, WarningOutlined, ToolOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom'; 
import { getMySessions } from '../services/bus';

const { Title, Text } = Typography;

const DriverSchedule: React.FC = () => {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const fetchSessions = async () => {
  setLoading(true);
  try {
    const res = await getMySessions();

    console.log('📌 getMySessions response:', res);
    console.log('📌 sessions raw:', res.sessions);

    setSessions(res.sessions || []);
  } catch (error) {
    console.error('❌ Lỗi gọi API getMySessions:', error);
    message.error('Lỗi tải lịch trình');
  } finally {
    setLoading(false);
  }
};


  useEffect(() => { fetchSessions(); }, []);

  // Chuyển sang trang báo cáo, mang theo thông tin chuyến đi (item)
  const goToIncident = (item: any) => {
    navigate('/driver/incident', { state: { assignment: item } });
  };

  const goToDeviceReport = (item: any) => {
    if (!item.iot_device_id) {
      message.warning('Xe này chưa có thiết bị IoT');
      return;
    }
    navigate('/driver/device-report', { state: { assignment: item } });
  };

  const renderItem = (item: any) => {
    const statusColor = item.status === 'in_progress' ? 'green' : item.status === 'completed' ? 'gray' : 'blue';
    const statusText = item.status === 'in_progress' ? 'Đang chạy' : item.status === 'completed' ? 'Hoàn thành' : 'Sắp chạy';

    let stopCount = 0;
    try {
      if (Array.isArray(item.stops)) stopCount = item.stops.length;
      else if (typeof item.stops === 'string') stopCount = JSON.parse(item.stops).length;
    } catch (e) { stopCount = 0; }

    return (
      <List.Item>
        <Card 
          style={{ width: '100%', borderTop: `4px solid ${item.status === 'in_progress' ? '#52c41a' : '#1677ff'}` }}
          bodyStyle={{ padding: '12px' }}
          actions={[
            <Button 
              danger type="text"
              icon={<WarningOutlined />} 
              onClick={() => goToIncident(item)}
              disabled={item.status === 'completed'}
            >
              Báo sự cố
            </Button>,
            <Button 
              type="text"
              icon={<ToolOutlined />} 
              onClick={() => goToDeviceReport(item)}
              disabled={item.status === 'completed'}
            >
              Lỗi IoT
            </Button>
          ]}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <Tag color={statusColor}>{statusText}</Tag>
            <Text type="secondary">{dayjs(item.start_time).format('DD/MM HH:mm')}</Text>
          </div>
          <Title level={5} style={{ margin: '0 0 8px 0' }}>{item.route_name}</Title>
          <Space direction="vertical" size={2} style={{ width: '100%' }}>
            <Text><CarOutlined /> Xe: <b>{item.license_plate}</b></Text>
            <Text><EnvironmentOutlined /> {stopCount > 0 ? `${stopCount} điểm dừng` : 'Chạy thẳng'}</Text>
          </Space>
        </Card>
      </List.Item>
    );
  };

  return (
    <div style={{ padding: '16px', maxWidth: 600, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>Lịch Trình</Title>
        <Button icon={<ReloadOutlined />} onClick={fetchSessions} shape="circle" />
      </div>

      <Tabs defaultActiveKey="active" items={[
        {
          key: 'active',
          label: 'Đang hoạt động',
          children: <List dataSource={sessions.filter(s => s.status !== 'completed')} loading={loading} renderItem={renderItem} />
        },
        {
          key: 'history',
          label: 'Lịch sử',
          children: <List dataSource={sessions.filter(s => s.status === 'completed')} loading={loading} renderItem={renderItem} />
        }
      ]} />
    </div>
  );
};

export default DriverSchedule;