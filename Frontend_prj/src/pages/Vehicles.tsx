import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Modal, Form, Input, InputNumber, Select, Tag, Space, message, Popconfirm,Row,Col } from 'antd';
import { EditOutlined, DeleteOutlined, CarOutlined, WifiOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { getUserInfo } from '../services/auth';
import { connectMQTT } from '../services/mqtt';

import DataTable from '../components/DataTable';
import type {BusData} from '../services/bus'
import { getAllBuses, addBus, updateBus, deleteBus } from '../services/bus';

interface BusResponse extends BusData {
  id: number;
  status: 'active' | 'maintenance' | 'stopped';
}

const AdminBusManager: React.FC = () => {
  const [buses, setBuses] = useState<BusResponse[]>([]);
  const [loading, setLoading] = useState(false);
  
  // State Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBus, setEditingBus] = useState<BusResponse | null>(null);
  const [form] = Form.useForm();
  const navigate = useNavigate();
  
  const userInfo = getUserInfo();
  const userRole = userInfo?.role || '';

  const canManage = userRole !== 'passenger'; 


  // Load Data
  const fetchBuses = async () => {
    setLoading(true);
    try {
      const res = await getAllBuses();
      setBuses(res.buses || []);
    } catch (error) {
      message.error('Lỗi tải danh sách xe');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBuses(); 

  const topicApprove = 'admin/approve';
  const client = connectMQTT([topicApprove], (topic, message) => {
    // if (topic === 'admin/approve') {
      const approvedDeviceId = message; 
      console.log("receipe", message)
      setBuses(prev =>
        prev.map(bus =>
          bus.iot_device_id === approvedDeviceId
            ? { ...bus, status: 'active' }
            : bus
        )
      );
    // }
  });

  return () => {
    if (client) client.end();
  };
  }, []);

  // Modal Handlers
  const handleOpenModal = (bus?: BusResponse) => {
    if (!canManage) return;
    if (bus) {
      setEditingBus(bus);
      form.setFieldsValue(bus);
    } else {
      setEditingBus(null);
      form.resetFields();
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (values: any) => {
    try {
      if (editingBus) {
        await updateBus(editingBus.id, values);
        message.success('Cập nhật thành công');
      } else {
        const payload = { ...values, status: 'active' };
        const res = await addBus(payload);
        if (res?.error) {
           message.error('Thêm thất bại: ' + res.error);
           return;
        }
        message.success('Thêm xe thành công');
      }
      setIsModalOpen(false);
      fetchBuses();
    } catch (error) {
      message.error('Lỗi hệ thống');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteBus(id);
      message.success('Đã xóa xe');
      fetchBuses();
    } catch (error) {
      message.error('Xóa thất bại');
    }
  };


  // Cấu hình Cột
  const columns: ColumnsType<BusResponse> = [
    { title: 'ID', dataIndex: 'id', width: 60, align: 'center', sorter: (a, b) => a.id - b.id },
    { title: 'Biển Số', dataIndex: 'license_plate', render: (text) => <b style={{ color: '#1677ff' }}>{text}</b> },
    { title: 'IoT Device', dataIndex: 'iot_device_id', render: (text) => <><WifiOutlined /> {text}</> },
    { title: 'Sức chứa', dataIndex: 'capacity', render: (val) => `${val} chỗ` },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      render: (status) => {
        let color = 'green';
        if (status === 'maintenance') color = 'orange';
        if (status === 'stopped') color = 'red';
        return <Tag color={color}>{status?.toUpperCase()}</Tag>;
      },
    },
   ...(canManage
    ? [
        {
          title: 'Hành động',
          width: 150,
          render: (_: any, record: BusResponse) => (
            <Space>
              <Button
                icon={<EditOutlined />}
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenModal(record);
                }}
              />
              <Popconfirm
                title="Xóa xe này?"
                onConfirm={(e) => {
                  e?.stopPropagation();
                  handleDelete(record.id);
                }}
              >
                <Button
                  icon={<DeleteOutlined />}
                  size="small"
                  danger
                  onClick={(e) => e.stopPropagation()}
                />
              </Popconfirm>
            </Space>
          ),
        },
      ]
    : []),
  ];

  return (
    <>
      <DataTable
        title={<><CarOutlined /> Quản Lý Đội Xe</>}
        columns={columns}
        dataSource={buses}
        loading={loading}
        onReload={fetchBuses}
        onAdd={canManage ? () => handleOpenModal() : undefined}
        onRow={(record: BusResponse) => ({
          onClick: () => {
            navigate(`/vehicles/${record.id}/${record.iot_device_id}/passenger`);
          }
        })}
        searchPlaceholder="Tìm biển số, mã IoT..."
        searchFields={['license_plate', 'iot_device_id']} 
      />

      <Modal
      title={editingBus ? "Cập nhật xe" : "Thêm xe mới"}
      open={isModalOpen}
      onCancel={() => setIsModalOpen(false)}
      onOk={() => form.submit()}
      width={700}       // Tăng width cho PC
      style={{ top: 20 }} // Không bị che trên mobile
    >
      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item name="license_plate" label="Biển số xe" rules={[{ required: true }]}>
              <Input placeholder="VD: 29B-123.45" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="iot_device_id" label="Mã thiết bị IoT" rules={[{ required: true }]}>
              <Input placeholder="VD: IOT-001" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item name="capacity" label="Sức chứa" rules={[{ required: true }]}>
              <InputNumber min={1} max={100} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          {editingBus && (
            <Col xs={24} md={12}>
              <Form.Item name="status" label="Trạng thái">
                <Select>
                  <Select.Option value="active">Active</Select.Option>
                  <Select.Option value="maintenance">Maintenance</Select.Option>
                  <Select.Option value="stopped">Stopped</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          )}
        </Row>
      </Form>
    </Modal>

    </>
  );
};

export default AdminBusManager;