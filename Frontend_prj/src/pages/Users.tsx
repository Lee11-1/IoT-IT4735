import { useState, useEffect } from 'react';
import Filter from '../components/Filter';
import type { FilterField, FilterValues } from '../components/Filter';
import UsersTable from '../components/users/table';
import type { User } from '../components/users/table';
import { getUserInfo } from '../services/auth';
import CreateUserDialog from '../components/users/dialog/create';
import EditUserDialog from '../components/users/dialog/edit';
import { fetchUsers, updateStatus } from "../services/auth";

const UsersPage = () => {
  const [data, setData] = useState<User[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 3,
    total: 0
  });
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState<any>({});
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

    const response = await fetchUsers(
      pagination.page,
      pagination.limit,
      filters
    );

    if (response?.data) {
      setData(response.data);
      setPagination(prev => ({
        ...prev,
        total: response.data.total
      }));
    }

    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, [pagination.page, pagination.limit, filters]);

  const filterFields: FilterField[] = [
    { name: 'email', label: 'Email', type: 'text', placeholder: 'Search by email' },
    {
      name: 'role',
      label: 'Role',
      type: 'select',
      options: [
        { label: 'System Admin', value: 'system_admin' },
        { label: 'Admin', value: 'admin' },
        { label: 'Manager', value: 'manager' },
        { label: 'User', value: 'user' }
      ]
    },
    {
      name: 'is_locked',
      label: 'Account Status',
      type: 'select',
      options: [
        { label: 'Active', value: 'false' },
        { label: 'Locked', value: 'true' }
      ]
    }
  ];

 
  const handleFilter = (values: FilterValues) => {
    setFilters(values);
    setPagination(prev => ({ ...prev, page: 1 })); // reset về trang 1
  };

  const handleReset = () => {
    setFilters({});
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleCreate = () => {
    if (!canCreate) return;
    setOpenCreate(true);
  };

  const handleEdit = (user: User) => {
    if (!canEdit) return;
    setSelectedUser(user);
    setOpenEdit(true);
  };

  const handleToggleStatus = async (user: User, newStatus: boolean) => {
    const previous = user.is_locked;

    updateUserInState({ ...user, is_locked: !newStatus });
    try {
        await updateStatus(user.id, !newStatus) 
    } catch (err) {
      updateUserInState({ ...user, is_locked: previous });
    }
  };
  
 const updateUserInState = (updatedUser: User) => {
  setData(prev =>
    prev.map(u => (u.id === updatedUser.id ? updatedUser : u))
  );
};


  const handleDelete = async (id: number) => {
    if (!canDelete) return;

    // TODO: gọi API xóa user
    console.log("Delete user id:", id);

    loadUsers(); // reload list sau khi xóa
  };

  return (
    <div style={{ width: '100%' }}>
      <div style={{ marginBottom: '16px', width: '100%' }}>
        <Filter
          fields={filterFields}
          onFilter={handleFilter}
          onReset={handleReset}
          onCreate={canCreate ? handleCreate : undefined}
        />
      </div>

      <UsersTable
        data={data}
        loading={loading}
        onEdit={canEdit ? handleEdit : undefined}
        onDelete={canDelete ? handleDelete : undefined}
        onToggleStatus = {canEdit ? handleToggleStatus : undefined}
        pagination={pagination}
        onPaginationChange={(page, limit) =>
          setPagination({ ...pagination, page, limit })
        }
      />

      <CreateUserDialog
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        onCreated={() => loadUsers()}
      />

      <EditUserDialog
        open={openEdit}
        onClose={() => setOpenEdit(false)}
        userData={selectedUser}
        onUpdated={() => loadUsers()}
      />
    </div>
  );
};

export default UsersPage;
