import React from 'react';
import { Card, Form, Input, Button, message, Typography } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeftOutlined, ToolOutlined } from '@ant-design/icons';
import { reportIncident } from '../services/bus';

const { Title, Text } = Typography;
const { TextArea } = Input;

const DriverDeviceReport: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const assignment = location.state?.assignment;

  const onFinish = async (values: any) => {
    if (!assignment) {
      message.error('Không xác định được chuyến đi');
      return;
    }

    try {
      const desc = `[Lỗi Thiết Bị] [Xe: ${assignment.license_plate}] ${values.description}`;
      
      await reportIncident({
        assignment_id: assignment.assignment_id,
        type: 'device_error',
        severity: 'high',
        description: desc
      });

      message.success('Đã báo lỗi thiết bị');
      navigate(-1);
    } catch (e) {
      message.error('Lỗi hệ thống');
    }
  };

  if (!assignment) {
    return (
      <div style={{ padding: 20, textAlign: 'center' }}>
        <Text type="danger">Vui lòng chọn chuyến đi từ trang Lịch trình.</Text> <br/>
        <Button onClick={() => navigate('/driver/schedule')} style={{ marginTop: 10 }}>Về Lịch Trình</Button>
      </div>
    );
  }

  return (
    <div style={{ padding: 16, maxWidth: 600, margin: '0 auto' }}>
      <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} style={{ marginBottom: 16 }}>Quay lại</Button>

      <Card title={<Title level={4} style={{ margin: 0 }}><ToolOutlined /> Báo Lỗi Thiết Bị (IoT)</Title>}>
        <div style={{ marginBottom: 20, padding: 12, background: '#f0f5ff', borderRadius: 8, border: '1px solid #adc6ff' }}>
           <Text strong>Xe:</Text> {assignment.license_plate} <br/>
           <Text strong>Device ID:</Text> {assignment.iot_device_id}
        </div>

        <Form layout="vertical" onFinish={onFinish}>
          <Form.Item name="description" label="Mô tả lỗi" rules={[{ required: true, message: 'Vui lòng nhập mô tả' }]}>
            <TextArea rows={5} placeholder="Ví dụ: Camera không lên nguồn, GPS sai vị trí..." />
          </Form.Item>

          <Button type="primary" htmlType="submit" block size="large">
            GỬI BÁO LỖI
          </Button>
        </Form>
      </Card>
    </div>
  );
};

export default DriverDeviceReport;