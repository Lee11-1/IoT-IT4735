import React from "react";
import { Table, Button, Space, Popconfirm, Tag, Avatar, Switch  } from "antd";
import { EditOutlined, DeleteOutlined, UserOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";

export interface User {
  id: number;
  employee_code?: string;
  full_name?: string;
  email: string;
  phone?: string;
  avatar_url?: string;
  role: string;
  is_locked: boolean;
}

interface PaginationProps {
  page: number;
  limit: number;
  total: number;
}

interface UsersTableProps {
  data: User[];
  loading?: boolean;
  pagination: PaginationProps;
  onPaginationChange: (page: number, limit: number) => void;
  onEdit?: (user: User) => void;
  onDelete?: (id: number) => void;
  onToggleStatus?: (user: User, newStatus: boolean) => void;
}

const UsersTable: React.FC<UsersTableProps> = ({
  data,
  loading = false,
  pagination,
  onPaginationChange,
  onEdit,
  onDelete,
  onToggleStatus
}) => {
  const hasActions = onEdit || onDelete;

  const columns: ColumnsType<User> = [
    {
      title: "Avatar",
      dataIndex: "avatar_url",
      key: "avatar_url",
      width: 80,
      render: (url: string | undefined) => <Avatar src={url} icon={<UserOutlined />} />,
    },
    {
      title: "Employee Code",
      dataIndex: "employee_code",
      key: "employee_code",
    },
    {
      title: "Full Name",
      dataIndex: "full_name",
      key: "full_name",
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
    },
    {
      title: "Phone",
      dataIndex: "phone",
      key: "phone",
    },
    {
      title: "Role",
      dataIndex: "role",
      key: "role",
      render: (role: string) => {
        const colorMap: Record<string, string> = {
          system_admin: "red",
          admin: "volcano",
          manager: "blue",
          user: "green",
        };
        return <Tag color={colorMap[role] || "default"}>{role}</Tag>;
      },
    },
      {
      title: "Status",
      dataIndex: "is_locked",
      key: "is_locked",
      render: (locked: boolean, record) => (
        <Switch
          checked={!locked}
          checkedChildren="Active"
          unCheckedChildren="Locked"
          onChange={(checked) => onToggleStatus?.(record, checked)}
        />
      ),
    },
    ...(hasActions
      ? [
          {
            title: "Actions",
            key: "actions",
            width: 160,
            render: (_, record) => (
              <Space>
                {onEdit && (
                  <Button
                    type="primary"
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => onEdit(record)}
                  >
                    Edit
                  </Button>
                )}

                {onDelete && (
                  <Popconfirm
                    title="Delete User"
                    description="Are you sure you want to delete this user?"
                    onConfirm={() => onDelete(record.id)}
                    okText="Yes"
                    cancelText="No"
                  >
                    <Button danger size="small" icon={<DeleteOutlined />} />
                  </Popconfirm>
                )}
              </Space>
            ),
          },
        ]
      : []),
  ];

  return (
    <Table
      columns={columns}
      dataSource={data}
      loading={loading}
      rowKey="id"
      pagination={{
        current: pagination.page,
        pageSize: pagination.limit,
        total: pagination.total,
        showSizeChanger: true,
        onChange: (page, limit) => onPaginationChange(page, limit),
      }}
    />
  );
};

export default UsersTable;
