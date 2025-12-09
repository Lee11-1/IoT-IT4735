import React, { useEffect, useState } from 'react';
import { Tag, Button, Select, message, Popconfirm, Modal, Form, Input, Row, Col,Switch } from 'antd';
import { AlertOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons';
import DataTable from '../components/DataTable';
import { getAllIncidents, deleteIncident, reportIncident, updateIncidentStatus } from '../services/bus';

const AdminIncidentManager: React.FC = () => {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIncident, setEditingIncident] = useState<any>(null);
  const [form] = Form.useForm();

  const fetchIncidents = async () => {
    setLoading(true);
    try {
      const res = await getAllIncidents();
      setIncidents(res.incidents || []);
    } catch (e) { message.error('Lỗi tải'); } 
    finally { setLoading(false); }
  };

  useEffect(() => { fetchIncidents(); }, []);

  const handleDelete = async (id: number) => {
    await deleteIncident(id);
    fetchIncidents();
  };

  const handleOpenModal = (incident?: any) => {
    if (incident) {
      setEditingIncident(incident);
      form.setFieldsValue({
        ...incident,
      });
    } else {
      setEditingIncident(null);
      form.resetFields();
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (values: any) => {
    try {
      if (editingIncident) {
        await updateIncidentStatus(editingIncident.id, values.status);
        message.success('Cập nhật trạng thái thành công');
      } else {
        await reportIncident(values);
        message.success('Báo cáo sự cố thành công');
      }
      setIsModalOpen(false);
      form.resetFields();
      fetchIncidents();
    } catch (e) {
      message.error('Thao tác thất bại');
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 50 },
    { title: 'Loại', dataIndex: 'type', render: (t:string) => <b>{t}</b> },
    { title: 'Mô tả', dataIndex: 'description' },
    { title: 'Mức độ', dataIndex: 'severity', render: (s:string) => <Tag color={s==='high'?'red':'green'}>{s}</Tag> },
    { title: 'Người báo', dataIndex: 'reporter' },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      render: (status: string, record: any) => (
        <Switch
          checked={status === 'resolved'}
          checkedChildren="Resolved"
          unCheckedChildren="Open"
          onChange={async (checked) => {
            try {
              await updateIncidentStatus(record.id, checked ? 'resolved' : 'open');
              message.success('Cập nhật trạng thái thành công');
              fetchIncidents(); // Load lại bảng
            } catch (e) {
              message.error('Cập nhật thất bại');
            }
          }}
        />
      )
    }
  ];

  return (
    <>
      <DataTable
        title={<><AlertOutlined /> Quản Lý Sự Cố</>}
        columns={columns}
        dataSource={incidents}
        loading={loading}
        onReload={fetchIncidents}
        onAdd={() => handleOpenModal()}
        searchPlaceholder="Tìm theo mô tả..."
        searchFields={['description', 'reporter', 'type']}
      />

      <Modal
        title={editingIncident ? "Cập nhật trạng thái sự cố" : "Báo cáo sự cố mới"}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
        width={700}
        style={{ top: 20 }}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="type" label="Loại sự cố" rules={[{ required: !editingIncident }]}>
                <Select placeholder="Chọn loại sự cố" disabled={!!editingIncident}>
                  <Select.Option value="vehicle">Xe</Select.Option>
                  <Select.Option value="route">Tuyến</Select.Option>
                  <Select.Option value="other">Khác</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="severity" label="Mức độ" rules={[{ required: !editingIncident }]}>
                <Select placeholder="Chọn mức độ" disabled={!!editingIncident}>
                  <Select.Option value="low">Thấp</Select.Option>
                  <Select.Option value="medium">Trung bình</Select.Option>
                  <Select.Option value="high">Cao</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          {!editingIncident && (
            <Form.Item name="description" label="Mô tả" rules={[{ required: true }]}>
              <Input.TextArea rows={4} placeholder="Mô tả chi tiết sự cố..." />
            </Form.Item>
          )}

          {editingIncident && (
            <Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}>
              <Select placeholder="Chọn trạng thái">
                <Select.Option value="open">Open</Select.Option>
                <Select.Option value="resolved">Resolved</Select.Option>
              </Select>
            </Form.Item>
          )}
        </Form>
      </Modal>
    </>
  );
};

export default AdminIncidentManager;
