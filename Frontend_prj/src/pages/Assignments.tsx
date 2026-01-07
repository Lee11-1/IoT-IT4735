import React, { useEffect, useState } from 'react';
import { Button, Modal, Form, Select, DatePicker, Tag, Space, message, Popconfirm,Row,Col } from 'antd';
import { ScheduleOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { getUserInfo } from '../services/auth';

// Import Component chung vừa tạo
import DataTable from '../components/DataTable';

// API
import { getAllAssignments, assignDriver, updateAssignment, deleteAssignment, getAllBuses, getAllRoutes } from '../services/bus';
import { fetchUsers } from '../services/auth'; 

const { RangePicker } = DatePicker;

const AdminAssignmentManager: React.FC = () => {
  const [assignments, setAssignments] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // State Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [form] = Form.useForm();
  const userInfo = getUserInfo();
  const userRole = userInfo?.role || '';
  const canManage = userRole !== 'passenger'; 

  const fetchData = async () => {
    setLoading(true);
    try {
      const [assRes, busRes, routeRes, userRes] = await Promise.all([
        getAllAssignments(),
        getAllBuses(),
        getAllRoutes(),
        fetchUsers(1, 1000) 
      ]);

      setAssignments(assRes.assignments || []);
      setBuses(busRes.buses || []);
      setRoutes(routeRes.routes || []);

      const allUsers = userRes.users || userRes.data || (Array.isArray(userRes) ? userRes : []);
      
      const driverList = allUsers.filter((u: any) => 
        u.role && u.role.toLowerCase() === 'driver'
      );


      setDrivers(driverList);

    } catch (error) {
      console.error("Lỗi fetch data:", error);
      message.error('Lỗi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleOpenModal = (item?: any) => {  
     if(item) { setEditingItem(item); form.setFieldsValue({...item, timeRange: [dayjs(item.start_time), dayjs(item.end_time)]}); }
     else { setEditingItem(null); form.resetFields(); }
     setIsModalOpen(true);
  };
  
  const handleSubmit = async (values: any) => {
  try {
    const payload = {
      driver_id: values.driver_id,
      bus_id: values.bus_id,
      route_id: values.route_id,
      start_time: values.timeRange[0].toISOString(),
      end_time: values.timeRange[1].toISOString(),
      status: editingItem ? values.status : 'scheduled',
    };

    if (editingItem) {
      await updateAssignment(editingItem.id, payload);
      message.success('Cập nhật phân công thành công');
    } else {
      await assignDriver(payload);
      message.success('Phân công mới thành công');
    }

    setIsModalOpen(false);
    fetchData();
  } catch (error: any) {
    console.error(error);
    message.error('Lỗi: Có thể trùng lịch hoặc lỗi hệ thống');
  }
};

  const handleDelete = async (id: number) => {
    await deleteAssignment(id);
    message.success('Đã xóa');
    fetchData();
  };

  const columns = [
    { title: 'STT', render: (_: any, __: any, idx: number) => idx + 1, width: 50, align: 'center' as const },
    { title: 'Tài xế', dataIndex: 'driver_name', render: (t:string) => <b>{t}</b> },
    { title: 'Biển số', dataIndex: 'license_plate' },
    { title: 'Tuyến', dataIndex: 'route_name' },
    { title: 'Bắt đầu', dataIndex: 'start_time', render: (t:string) => dayjs(t).format('DD/MM HH:mm') },
    { title: 'Trạng thái', dataIndex: 'status', render: (s:string) => <Tag color={s==='completed'?'green':'blue'}>{s}</Tag> },
    ...(canManage ? [
       {
      title: 'Hành động',
      render: (_: any, record: any) => (
        <Space>
          <Button icon={<EditOutlined />} size="small" onClick={() => handleOpenModal(record)} />
          <Popconfirm title="Xóa?" onConfirm={() => handleDelete(record.id)}>
            <Button icon={<DeleteOutlined />} size="small" danger />
          </Popconfirm>
        </Space>
      ),
    },
    ] : [])
   
  ];

  return (
    <>
      <DataTable
        title={<><ScheduleOutlined /> Quản Lý Phân Công</>}
        columns={columns}
        dataSource={assignments} 
        loading={loading}
        onReload={fetchData}
        onAdd={canManage ? () => handleOpenModal() : undefined}
        searchPlaceholder="Tìm tên tài xế, biển số..."
        searchFields={['driver_name', 'license_plate', 'route_name']}
      />

      <Modal
        title={editingItem ? "Sửa phân công" : "Phân công mới"}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
        width={800}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="driver_id" label="Tài xế" rules={[{ required: true }]}>
                <Select placeholder="Chọn tài xế" options={drivers.map((d:any)=>({label:d.full_name, value:d.id}))} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="bus_id" label="Xe Bus" rules={[{ required: true }]}>
                <Select placeholder="Chọn xe" options={buses.map((b:any)=>({label:b.license_plate, value:b.id}))} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="route_id" label="Tuyến đường" rules={[{ required: true }]}>
                <Select placeholder="Chọn tuyến" options={routes.map((r:any)=>({label:r.route_name, value:r.id}))} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="timeRange" label="Thời gian thực hiện" rules={[{ required: true }]}>
                <RangePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          {editingItem && (
            <Form.Item name="status" label="Trạng thái">
              <Select>
                <Select.Option value="scheduled">Scheduled</Select.Option>
                <Select.Option value="in_progress">In Progress</Select.Option>
                <Select.Option value="completed">Completed</Select.Option>
              </Select>
            </Form.Item>
          )}
        </Form>
      </Modal>
    </>
  );
};

export default AdminAssignmentManager;