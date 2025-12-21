import React, { useEffect, useState } from 'react';
import { Card, Form, Select, Button, Input, message, Typography } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { reportIncident, getMySessions } from '../services/bus';

const { Title, Text } = Typography;
const { TextArea } = Input;

const DriverIncident: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [form] = Form.useForm();
  
  const preSelectedAssignment = location.state?.assignment;

  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Load danh sách chuyến đi (để dự phòng trường hợp user vào thẳng link này)
  useEffect(() => {
    const loadData = async () => {
      if (preSelectedAssignment) return; // Nếu đã có assignment từ trang trước thì không cần load
      try {
        const res = await getMySessions();
        // Chỉ lấy các chuyến chưa hoàn thành
        setAssignments((res.sessions || []).filter((s: any) => s.status !== 'completed'));
      } catch (e) { message.error('Không tải được danh sách chuyến'); }
    };
    loadData();
  }, [preSelectedAssignment]);

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      // Ưu tiên lấy ID từ trang trước, nếu không thì lấy từ Dropdown form
      const assignmentId = preSelectedAssignment?.assignment_id || values.assignment_id;
      
      if (!assignmentId) {
        message.error('Vui lòng chọn chuyến đi gặp sự cố');
        return;
      }

      await reportIncident({
        assignment_id: assignmentId,
        type: values.type,
        severity: values.severity,
        description: values.description
      });
      
      message.success('Gửi báo cáo thành công!');
      navigate(-1); 
    } catch (e) {
      message.error('Gửi thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: 16, maxWidth: 600, margin: '0 auto' }}>
      <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} style={{ marginBottom: 16 }}>Quay lại</Button>
      
      <Card title={<Title level={4} style={{ margin: 0 }}>⚠️ Báo Cáo Sự Cố</Title>}>
        <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ severity: 'medium' }}>
          
          {preSelectedAssignment ? (
             <div style={{ marginBottom: 16, padding: 12, background: '#fff1f0', borderRadius: 8, border: '1px solid #ffa39e' }}>
                <Text strong>Tuyến:</Text> {preSelectedAssignment.route_name} <br/>
                <Text strong>Xe:</Text> {preSelectedAssignment.license_plate}
             </div>
          ) : (
            // Nếu chưa chọn thì hiện Dropdown
            <Form.Item name="assignment_id" label="Chọn chuyến đi" rules={[{ required: true }]}>
              <Select placeholder="Chọn chuyến đang chạy...">
                {assignments.map(a => (
                  <Select.Option key={a.assignment_id} value={a.assignment_id}>
                    {a.route_name} - {a.license_plate}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          )}

          <Form.Item name="type" label="Loại sự cố" rules={[{ required: true }]}>
            <Select>
              <Select.Option value="traffic_jam">Tắc đường</Select.Option>
              <Select.Option value="accident">Tai nạn va chạm</Select.Option>
              <Select.Option value="breakdown">Hỏng xe giữa đường</Select.Option>
              <Select.Option value="other">Khác</Select.Option>
            </Select>
          </Form.Item>
          
          <Form.Item name="severity" label="Mức độ">
            <Select>
              <Select.Option value="low">Thấp</Select.Option>
              <Select.Option value="medium">Trung bình</Select.Option>
              <Select.Option value="high">Cao (Nghiêm trọng)</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item name="description" label="Mô tả" rules={[{ required: true }]}>
            <TextArea rows={4} placeholder="Mô tả chi tiết sự việc..." />
          </Form.Item>

          <Button type="primary" danger htmlType="submit" loading={loading} block size="large">
            GỬI BÁO CÁO
          </Button>
        </Form>
      </Card>
    </div>
  );
};

export default DriverIncident;