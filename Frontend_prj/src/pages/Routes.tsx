import React, { useEffect, useState } from 'react';
import { Button, Modal, Form, Input, InputNumber, Space, message, Popconfirm, Tooltip, Row, Col } from 'antd';
import { EditOutlined, DeleteOutlined, EnvironmentOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import DataTable from '../components/DataTable';
import { getUserInfo } from '../services/auth';

import { getAllRoutes, createRoute, updateRoute, deleteRoute } from '../services/bus';
import type {RouteData} from '../services/bus'
interface RouteResponse extends RouteData {
  id: number;
}

const AdminRouteManager: React.FC = () => {
  const [routes, setRoutes] = useState<RouteResponse[]>([]);
  const [loading, setLoading] = useState(false);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<RouteResponse | null>(null);
  const [form] = Form.useForm();
 
  const userInfo = getUserInfo();
  const userRole = userInfo?.role || '';

  const canManage = userRole !== 'passenger'; 

  const fetchRoutes = async () => {
    setLoading(true);
    try {
      const res = await getAllRoutes();
      setRoutes(res.routes || []);
    } catch (error) {
      message.error('Lỗi tải danh sách tuyến');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRoutes(); }, []);

  const handleOpenModal = (route?: RouteResponse) => {
    if (!canManage) return;

    if (route) {
      setEditingRoute(route);
      const stopsString = Array.isArray(route.stops) ? route.stops.join(', ') : '';
      form.setFieldsValue({ ...route, stopsInput: stopsString });
    } else {
      setEditingRoute(null);
      form.resetFields();
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (values: any) => {
    try {
      const stopsArray = values.stopsInput 
        ? values.stopsInput.split(',').map((s: string) => s.trim()).filter((s: string) => s !== '')
        : [];

      const payload: RouteData = {
        route_name: values.route_name,
        start_point: values.start_point,
        end_point: values.end_point,
        estimated_duration: Number(values.estimated_duration),
        stops: stopsArray
      };

      if (editingRoute) {
        await updateRoute(editingRoute.id, payload);
        message.success('Cập nhật thành công');
      } else {
        await createRoute(payload);
        message.success('Tạo tuyến thành công');
      }
      setIsModalOpen(false);
      fetchRoutes();
    } catch (error) {
      message.error('Có lỗi xảy ra');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteRoute(id);
      message.success('Đã xóa tuyến');
      fetchRoutes();
    } catch (error) {
      message.error('Xóa thất bại');
    }
  };

  const columns: ColumnsType<RouteResponse> = [
    { title: 'ID', dataIndex: 'id', width: 60, align: 'center' },
    { title: 'Tên Tuyến', dataIndex: 'route_name', render: (t) => <b>{t}</b> },
    { title: 'Lộ trình', render: (_, r) => <span>{r.start_point} <span style={{color: '#999'}}>➝</span> {r.end_point}</span> },
    { title: 'Thời gian', dataIndex: 'estimated_duration', render: (val) => `${val} phút` },
    {
      title: 'Các trạm dừng',
      dataIndex: 'stops',
      ellipsis: { showTitle: false },
      render: (stops) => (
        <Tooltip placement="topLeft" title={Array.isArray(stops) ? stops.join(' -> ') : stops}>
          {Array.isArray(stops) ? stops.join(', ') : 'Không có trạm'}
        </Tooltip>
      ),
    },
       ...(canManage
    ? [
       {
      title: 'Hành động',
      width: 150,
      render: (_, record) => (
        <Space>
          <Button icon={<EditOutlined />} size="small" onClick={() => handleOpenModal(record)} />
          <Popconfirm title="Xóa tuyến này?" onConfirm={() => handleDelete(record.id)}>
            <Button icon={<DeleteOutlined />} size="small" danger />
          </Popconfirm>
        </Space>
      ),
    }
    ] : [])
   
  ];

  return (
    <>
      <DataTable
        title={<><EnvironmentOutlined /> Quản Lý Tuyến Đường</>}
        columns={columns}
        dataSource={routes}
        loading={loading}
        onReload={fetchRoutes}
        onAdd={canManage ? () => handleOpenModal() : undefined}
        searchPlaceholder="Tìm tên tuyến, điểm đi/đến..."
        searchFields={['route_name', 'start_point', 'end_point']} 
      />

      <Modal
        title={editingRoute ? "Sửa tuyến" : "Tạo tuyến mới"}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
        width={700}
        style={{top:20}}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item name="route_name" label="Tên tuyến" rules={[{ required: true }]}>
            <Input placeholder="VD: Tuyến 01: BX Mỹ Đình - BX Giáp Bát" />
          </Form.Item>
          
          <Row gutter={16}> 
            <Col xs={24} md={12}>
              <Form.Item name="start_point" label="Điểm đi" rules={[{ required: true }]}>
                <Input placeholder="Nơi bắt đầu" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="end_point" label="Điểm đến" rules={[{ required: true }]}>
                <Input placeholder="Nơi kết thúc" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="estimated_duration" label="Thời gian (phút)" rules={[{ required: true }]}>
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="stopsInput" label="Danh sách trạm dừng">
            <Input.TextArea rows={4} placeholder="Trạm A, Trạm B..." />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default AdminRouteManager;