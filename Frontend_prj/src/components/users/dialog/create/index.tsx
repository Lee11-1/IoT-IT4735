import React, { useState } from 'react';
import { Modal, message } from 'antd';
import UserForm from '../../form';
import { create } from '../../../../services/auth'

interface CreateUserDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (newUser: any) => void; 
}

const CreateUserDialog: React.FC<CreateUserDialogProps> = ({
  open,
  onClose,
  onCreated
}) => {

  const [loading, setLoading] = useState(false);

    const handleCreate = async (formValues: any) => {
    setLoading(true);

    setTimeout( async () =>   {
      setLoading(false);
      const newUser = {
        ...formValues
      };

      const result = await create(newUser )
      message.success("User created successfully (hardcoded)");
      console.log("Created user:", result);

      onClose(); 
    }, 1000);
  };

  const handleCancel = () => {
    onClose();
  };

  return (
    <Modal
      title="Create User"
      open={open}
      onCancel={handleCancel}
      footer={null}
      destroyOnClose
    >
      <UserForm
        initialValues={{}}
        onSubmit={handleCreate}
        loading={loading}
        onCancel={handleCancel}
      />
    </Modal>
  );
};

export default CreateUserDialog;
