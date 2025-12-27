import React from 'react';
import { Form, Input, Select, Button, Space, Switch } from 'antd';
import type { FormInstance } from 'antd';

export interface User {
  id?: number;
  employee_code?: string;
  email: string;
  phone?: string;
  password?: string;
  full_name?: string;
  avatar_url?: string;
  role: string;
  is_locked?: boolean;
}

interface UserFormProps {
  form: FormInstance;
  initialValues?: User;
  onSubmit: (values: User) => void;
  loading?: boolean;
  isEdit?: boolean;
}

const UserForm: React.FC<UserFormProps> = ({ 
  form, 
  initialValues, 
  onSubmit, 
  loading = false,
  isEdit = false 
}) => {

  const handleFinish = (values: any) => {
    const formData: User = {
      ...initialValues,
      ...values,
    };
    onSubmit(formData);
  };

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={initialValues}
      onFinish={handleFinish}
    >

      {/* Employee Code */}
      <Form.Item
        label="Employee Code"
        name="employee_code"
      >
        <Input placeholder="EMP001" disabled={isEdit} />
      </Form.Item>

      {/* Full Name */}
      <Form.Item
        label="Full Name"
        name="full_name"
        rules={[{ required: true, message: 'Please input full name!' }]}
      >
        <Input placeholder="Nguyen Van A" />
      </Form.Item>

      {/* Email */}
      <Form.Item
        label="Email"
        name="email"
        rules={[
          { required: true, message: 'Please input email!' },
          { type: 'email', message: 'Please input valid email!' }
        ]}
      >
        <Input placeholder="user@example.com" disabled={isEdit} />
      </Form.Item>

      {/* Phone */}
      <Form.Item
        label="Phone"
        name="phone"
      >
        <Input placeholder="0123456789" />
      </Form.Item>

      {/* Avatar URL */}
      <Form.Item
        label="Avatar URL"
        name="avatar_url"
      >
        <Input placeholder="https://example.com/avatar.jpg" />
      </Form.Item>

      {/* Role */}
      <Form.Item
        label="Role"
        name="role"
        rules={[{ required: true, message: 'Please select role!' }]}
      >
        <Select
          placeholder="Select role"
          options={[
            { label: 'System Admin', value: 'system_admin' },
            { label: 'Manager', value: 'admin' },
            { label: 'Driver', value: 'driver' },
            { label: 'User', value: 'passenger' },
          ]}
        />
      </Form.Item>

      {/* Is Locked */}
      <Form.Item
        label="Account Locked"
        name="is_locked"
        valuePropName="checked"
      >
        <Switch checkedChildren="Locked" unCheckedChildren="Active" />
      </Form.Item>

      {/* Password - only show when creating */}
      {!isEdit && (
        <Form.Item
          label="Password"
          name="password"
          rules={[
            { required: true, message: 'Please input password!' },
            { min: 6, message: 'Password must be at least 6 characters!' }
          ]}
        >
          <Input.Password placeholder="Enter password" />
        </Form.Item>
      )}

      <Form.Item>
        <Space>
          <Button type="primary" htmlType="submit" loading={loading}>
            {isEdit ? 'Update' : 'Create'}
          </Button>
          <Button htmlType="reset">
            Reset
          </Button>
        </Space>
      </Form.Item>
    </Form>
  );
};

export default UserForm;
