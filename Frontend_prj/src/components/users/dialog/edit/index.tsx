import React, { useState } from 'react';
import { Modal, message } from 'antd';
import UserForm from '../../form';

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
    setLoading(true);

    setTimeout(() => {
      setLoading(false);

      const updatedUser = {
        ...userData,
        ...formValues
      };

      message.success("User updated successfully (hardcoded)");
      console.log("Updated user:", updatedUser);

      onUpdated && onUpdated(updatedUser);
      onClose();
    }, 1000);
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
