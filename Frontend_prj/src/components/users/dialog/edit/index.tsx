import React, { useState } from 'react';
import { Modal, message } from 'antd';
import UserForm from '../../form';
import { updateUserInfo } from '../../../../services/auth';

interface EditUserDialogProps {
  open: boolean;
  onClose: () => void;
  userData: any;
  onUpdated?: (updated: any) => void;
}

const EditUserDialog: React.FC<EditUserDialogProps> = ({
  open,
  onClose,
  userData,
  onUpdated
}) => {
  const [loading, setLoading] = useState(false);

  const handleUpdate = async (formValues: any) => {
    if (!userData?.id) {
      message.error('Thiếu ID người dùng');
      return;
    }

    setLoading(true);
    try {
      const res = await updateUserInfo({
        ...formValues,
        id: userData.id, // ✅ bắt buộc
      });

      if (!res.success) {
        message.error(res.message || 'Cập nhật thất bại');
        return;
      }

      message.success(res.message || 'Cập nhật người dùng thành công');

      // 👉 merge data mới để update table ngay
      const updatedUser = {
        ...userData,
        ...formValues,
      };

      onUpdated?.(updatedUser);
      onClose();
    } catch (error) {
      console.error(error);
      message.error('Lỗi hệ thống');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    onClose();
  };

  return (
    <Modal
      title="Edit User"
      open={open}
      onCancel={handleCancel}
      footer={null}
      destroyOnClose
    >
      <UserForm
        initialValues={userData || {}}
        onSubmit={handleUpdate}
        loading={loading}
        onCancel={handleCancel}
        isEdit={true}
      />
    </Modal>
  );
};

export default EditUserDialog;
