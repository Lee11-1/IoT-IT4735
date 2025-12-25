import React, { useState, useEffect } from 'react';
import { 
  Tag, Button, Space, message, Switch, Popconfirm, Avatar 
} from 'antd';
import { 
  EditOutlined, DeleteOutlined, UserOutlined, TeamOutlined 
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import DataTable from '../components/DataTable';
import CreateUserDialog from '../components/users/dialog/create';
import EditUserDialog from '../components/users/dialog/edit';

import { fetchUsers, updateStatus, getUserInfo } from "../services/auth";
import type { User } from '../components/users/table'; 

const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  
  const [openCreate, setOpenCreate] = useState(false);
  const [openEdit, setOpenEdit] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const userInfo = getUserInfo();
  const userRole = userInfo?.role || '';
  const canCreate = userRole === 'system_admin';
  const canEdit = userRole === 'system_admin';
  const canDelete = userRole === 'system_admin';

  const loadUsers = async () => {
    setLoading(true);
    try {
      const response = await fetchUsers(1, 1000, {}); 
      
      const userList = response.data?.users || response.data || [];
      setUsers(userList);
    } catch (error) {
      message.error('Lỗi tải danh sách người dùng');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUsers(); }, []);

  const handleEdit = (user: User) => {
    setSelectedUser(user);
    setOpenEdit(true);
  };

  const handleToggleStatus = async (user: User, checked: boolean) => {
    const previousState = users;
    setUsers(prev => prev.map(u => u.id === user.id ? { ...u, is_locked: !checked } : u));

    try {
      
      await updateStatus(user.id, !checked); 
      message.success(`Đã ${checked ? 'mở khóa' : 'khóa'} tài khoản ${user.email}`);
    } catch (error) {
      message.error('Lỗi cập nhật trạng thái');
      setUsers(previousState);
    }
  };

  const handleDelete = async (id: number) => {
    message.warning("Chức năng xóa chưa được kích hoạt (Demo)");
    // await deleteUser(id);
    // loadUsers();
  };

  const columns: ColumnsType<User> = [
    { 
      title: 'ID', dataIndex: 'id', width: 60, align: 'center', sorter: (a, b) => a.id - b.id 
    },
    {
      title: 'User Info',
      key: 'info',
      render: (_, record) => (
        <Space>
          <Avatar src={record.avatar_url} icon={<UserOutlined />} />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: 600 }}>{record.full_name}</span>
            <span style={{ fontSize: 12, color: '#888' }}>{record.email}</span>
          </div>
        </Space>
      )
    },
    { 
      title: 'Mã NV', dataIndex: 'employee_code', width: 100 
    },
    { 
      title: 'SĐT', dataIndex: 'phone', width: 120 
    },
    {
      title: 'Vai trò',
      dataIndex: 'role',
      width: 120,
      filters: [
        { text: 'System Admin', value: 'system_admin' },
        { text: 'Admin', value: 'admin' },
        { text: 'Driver', value: 'driver' },
        { text: 'Staff', value: 'staff' },
      ],
      onFilter: (value: any, record) => record.role === value,
      render: (role: string) => {
        let color = 'blue';
        if (role === 'system_admin') color = 'geekblue';
        if (role === 'admin') color = 'purple';
        if (role === 'driver') color = 'green';
        return <Tag color={color}>{role.toUpperCase()}</Tag>;
      }
    },
    {
      title: 'Trạng thái',
      dataIndex: 'is_locked',
      width: 100,
      render: (isLocked: boolean, record) => (
        <Switch
          checked={!isLocked} 
          checkedChildren="Active"
          unCheckedChildren="Locked"
          onChange={(checked) => handleToggleStatus(record, checked)}
          disabled={!canEdit} 
        />
      )
    },
    {
      title: 'Hành động',
      key: 'action',
      width: 100,
      render: (_, record) => (
        <Space>
          {canEdit && (
            <Button 
              icon={<EditOutlined />} 
              size="small" 
              onClick={() => handleEdit(record)} 
            />
          )}
          {canDelete && (
            <Popconfirm 
              title="Xóa người dùng này?" 
              onConfirm={() => handleDelete(record.id)}
            >
              <Button icon={<DeleteOutlined />} size="small" danger />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <>
      <DataTable
        title={<><TeamOutlined /> Quản Lý Người Dùng</>}
        columns={columns}
        dataSource={users}
        loading={loading}
        onReload={loadUsers}
        
        // Chỉ hiện nút Thêm mới nếu có quyền
        onAdd={canCreate ? () => setOpenCreate(true) : undefined}
        
        // Cấu hình tìm kiếm Client-side
        searchPlaceholder="Tìm tên, email, mã NV..."
        searchFields={['full_name', 'email', 'employee_code', 'phone']}
      />

      {/* MODAL CREATE */}
      <CreateUserDialog
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        onCreated={() => {
          setOpenCreate(false);
          loadUsers();
        }}
      />

      {/* MODAL EDIT */}
      {selectedUser && (
        <EditUserDialog
          open={openEdit}
          onClose={() => {
            setOpenEdit(false);
            setSelectedUser(null);
          }}
          userData={selectedUser}
          onUpdated={() => {
            setOpenEdit(false);
            loadUsers();
          }}
        />
      )}
    </>
  );
};

export default UsersPage;