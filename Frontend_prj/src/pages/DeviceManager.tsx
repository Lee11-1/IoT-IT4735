import React, { useEffect, useState } from 'react';
import { 
  Button, Modal, Form, Input, Select, Tag, Space, message, Popconfirm, Badge, Tooltip 
} from 'antd';
import { 
  LaptopOutlined, PoweroffOutlined, CloudUploadOutlined, 
  ExclamationCircleOutlined
} from '@ant-design/icons';
import DataTable from '../components/DataTable';

import { getAllDevices, registerDevice, restartDevice, triggerOTA } from '../services/device';
import type { DeviceData } from '../services/device';
import { getAllBuses } from '../services/bus'; 

const AdminDeviceManager: React.FC = () => {
  const [devices, setDevices] = useState<DeviceData[]>([]);
  const [buses, setBuses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Modal Register
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<DeviceData | null>(null);
  
  // Modal OTA
  const [isOTAOpen, setIsOTAOpen] = useState(false);
  const [otaTargetDevice, setOtaTargetDevice] = useState<number | null>(null);

  const [form] = Form.useForm();
  const [otaForm] = Form.useForm();

  // Load dữ liệu
  const fetchData = async () => {
    setLoading(true);
    try {
      const [devRes, busRes] = await Promise.all([getAllDevices(), getAllBuses()]);
      const sortedDevices = (devRes || []).slice().sort(
        (a: any, b: any) => a.id - b.id
      );

      setDevices(sortedDevices);
      setBuses(busRes.buses || []);
    } catch (error) {
      message.error('Lỗi tải dữ liệu thiết bị');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);


  // 1. Register / Update
  const handleOpenModal = (device?: DeviceData) => {
    if (device) {
      setEditingDevice(device);
      form.setFieldsValue(device);
    } else {
      setEditingDevice(null);
      form.resetFields();
    }
    setIsModalOpen(true);
  };

  const handleRegisterSubmit = async (values: any) => {
    try {
      await registerDevice(values);
      message.success(editingDevice ? 'Cập nhật thành công' : 'Đăng ký thiết bị thành công');
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      message.error('Lỗi lưu dữ liệu');
    }
  };

  const handleRestart = async (id: number) => {
    try {
      await restartDevice(id);
      message.success('Đã gửi lệnh khởi động lại');
      fetchData();
    } catch (error) {
      message.error('Gửi lệnh thất bại');
    }
  };

  const handleOpenOTA = (id: number) => {
    setOtaTargetDevice(id);
    otaForm.resetFields();
    setIsOTAOpen(true);
  };

  const handleOTASubmit = async (values: any) => {
    if (!otaTargetDevice) return;
    try {
      await triggerOTA(otaTargetDevice, values.target_version, values.firmware_url);
      message.success('Đã gửi lệnh cập nhật Firmware');
      setIsOTAOpen(false);
      fetchData();
    } catch (error) {
      message.error('Lỗi OTA');
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 50,  sorter:(a:any, b:any)=> a.id - b.i },
    { 
      title: 'Trạng thái', 
      dataIndex: 'calculated_status',
      render: (status: string) => {
        const isOnline = status === 'online';
        const isUpdating = status === 'updating';
        return (
          <Badge 
            status={isUpdating ? 'processing' : isOnline ? 'success' : 'error'} 
            text={isUpdating ? 'Updating' : isOnline ? 'Online' : 'Offline'} 
          />
        );
      }
    },
    { 
      title: 'Tên thiết bị', 
      dataIndex: 'name', 
      render: (text: string, r: any) => (
        <div>
          <b>{text}</b>
          <div style={{fontSize: '12px', color: '#888'}}>{r.hardware_id}</div>
        </div>
      ) 
    },
    { 
      title: 'Loại', 
      dataIndex: 'type',
      render: (t: string) => <Tag>{t.toUpperCase()}</Tag>
    },
    { 
      title: 'Gắn trên xe', 
      dataIndex: 'license_plate',
      render: (t: string) => t ? <b style={{color: '#1677ff'}}>{t}</b> : <i style={{color: '#ccc'}}>Chưa gán</i>
    },
    { 
      title: 'Firmware', 
      dataIndex: 'firmware_version',
      render: (v: string) => <Tag color="geekblue">{v}</Tag>
    },
    { 
      title: 'Ping cuối', 
      dataIndex: 'last_ping',
      render: (t: string) => t ? new Date(t).toLocaleTimeString() : '-'
    },
    {
      title: 'Tác vụ',
      width: 180,
      render: (_: any, record: any) => (
        <Space>
          <Tooltip title="Sửa thông tin">
            <Button size="small" icon={<LaptopOutlined />} onClick={() => handleOpenModal(record)} />
          </Tooltip>
          
          <Popconfirm title="Restart thiết bị?" onConfirm={() => handleRestart(record.id)}>
             <Button size="small" icon={<PoweroffOutlined />} danger />
          </Popconfirm>

          <Tooltip title="Cập nhật Firmware (OTA)">
            <Button size="small" icon={<CloudUploadOutlined />} type="dashed" onClick={() => handleOpenOTA(record.id)} />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <>
      <DataTable
        title={<><ExclamationCircleOutlined /> Quản Lý Thiết Bị IoT</>}
        columns={columns}
        dataSource={devices}
        loading={loading}
        onReload={fetchData}
        onAdd={() => handleOpenModal()}
        searchPlaceholder="Tìm tên, hardware ID..."
        searchFields={['name', 'hardware_id', 'license_plate']}
      />

      <Modal
        title={editingDevice ? "Cập nhật thiết bị" : "Đăng ký thiết bị mới"}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={form.submit}
      >
        <Form form={form} layout="vertical" onFinish={handleRegisterSubmit}>
          <Form.Item name="hardware_id" label="Hardware ID (MAC/Serial)" rules={[{ required: true }]}>
            <Input disabled={!!editingDevice} placeholder="VD: MAC-AA-BB-CC-01" />
          </Form.Item>
          <Form.Item name="name" label="Tên gợi nhớ" rules={[{ required: true }]}>
            <Input placeholder="VD: Cam Cửa Trước" />
          </Form.Item>
          <Form.Item name="type" label="Loại thiết bị" rules={[{ required: true }]}>
             <Select>
                <Select.Option value="camera_ai">Camera AI</Select.Option>
                <Select.Option value="gateway">Gateway trung tâm</Select.Option>
                <Select.Option value="gps_tracker">Định vị GPS</Select.Option>
                <Select.Option value="counter_sensor">Cảm biến đếm</Select.Option>
             </Select>
          </Form.Item>
          <Form.Item name="bus_id" label="Gắn vào xe (Tùy chọn)">
             <Select placeholder="Chọn xe" allowClear>
                {buses.map((b: any) => (
                   <Select.Option key={b.id} value={b.id}>{b.license_plate}</Select.Option>
                ))}
             </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Cập nhật Firmware (OTA)"
        open={isOTAOpen}
        onCancel={() => setIsOTAOpen(false)}
        onOk={otaForm.submit}
        okText="Gửi lệnh Update"
        okButtonProps={{ danger: true }}
      >
         <Form form={otaForm} layout="vertical" onFinish={handleOTASubmit}>
            <Form.Item name="target_version" label="Phiên bản mới" rules={[{ required: true }]}>
               <Input placeholder="VD: 2.0.1" />
            </Form.Item>
            <Form.Item name="firmware_url" label="URL file Firmware">
               <Input placeholder="https://server.com/firmware/update.bin" />
            </Form.Item>
            <p style={{color: 'red', fontSize: '12px'}}>
               * Lưu ý: Thiết bị sẽ tạm dừng hoạt động trong quá trình cập nhật.
            </p>
         </Form>
      </Modal>
    </>
  );
};

export default AdminDeviceManager;