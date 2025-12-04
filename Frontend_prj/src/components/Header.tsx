import { Layout, Input, Avatar, Badge, Space, Dropdown, List, Menu } from 'antd';
import { BellOutlined, SearchOutlined, UserOutlined, LogoutOutlined, SettingOutlined, ProfileOutlined, MenuOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../services/auth';

const { Header } = Layout;

interface NotificationItem {
  id: number;
  message: string;
}

export default function AppHeader() {
  const navigate = useNavigate();
  const [time, setTime] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [searchVisible, setSearchVisible] = useState(false);

  
  const handleLogout = () => {
    logout();
    navigate('/login');
  };
  // Cập nhật thời gian
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const formatted = now.toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false, 
      });
      setTime(formatted);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Giả lập thông báo
  useEffect(() => {
    const data = {
      unreadNotifications: 5,
      notifications: [
        { id: 1, message: 'Thiết bị A vượt ngưỡng nhiệt độ!' },
        { id: 2, message: 'Thiết bị B mất kết nối.' },
        { id: 3, message: 'Cập nhật firmware cho thiết bị C.' },
        { id: 4, message: 'Thiết bị D hoạt động trở lại.' },
        { id: 5, message: 'Báo cáo hàng ngày đã sẵn sàng.' },
      ],
    };
    setUnreadCount(data.unreadNotifications);
    setNotifications(data.notifications);
  }, []);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Menu dropdown thông báo
  const notificationMenu = (
    <div style={{ width: 300, background: '#fff', borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.15)', padding: '8px 0' }}>
      <List<NotificationItem>
        dataSource={notifications}
        locale={{ emptyText: 'Không có thông báo nào' }}
        renderItem={(item) => (
          <List.Item key={item.id} style={{ padding: '8px 16px', cursor: 'pointer', borderBottom: '1px solid #f0f0f0' }}>
            <span>{item.message}</span>
          </List.Item>
        )}
      />
    </div>
  );

  // Menu dropdown avatar
  const userMenu = (
    <Menu
      items={[
        { key: 'profile', label: 'Profile', icon: <ProfileOutlined />, onClick: () => navigate('/profile') },
        { key: 'settings', label: 'Setting', icon: <SettingOutlined />, onClick: () => navigate('/settings') },
        { type: 'divider' },
        { key: 'logout', label: 'Logout', icon: <LogoutOutlined />, danger: true, onClick: handleLogout },
      ]}
    />
  );

  return (
    <Header style={{ padding: '0 16px', background: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
      {/* Middle / Search input chỉ hiện khi desktop */}
      {/* Search area */}
      {windowWidth >= 768 || searchVisible ? (
        <Input
          placeholder="Tìm kiếm..."
          prefix={<SearchOutlined />}
          style={{ width: 220 }}
          autoFocus
          onBlur={() => setSearchVisible(false)} // mất focus sẽ ẩn trên mobile
        />
      ) : (
        <SearchOutlined
          style={{ fontSize: 20, cursor: 'pointer' }}
          onClick={() => setSearchVisible(true)}
        />
      )}


      {/* Right: Time, Notifications, Avatar */}
      <Space size="middle" align="center">
        {windowWidth >= 480 && <div style={{ fontWeight: 500, fontSize: 14 }}>{time}</div>}

        <Dropdown overlay={notificationMenu} trigger={['click']} placement="bottomRight">
          <Badge count={unreadCount} overflowCount={9}>
            <BellOutlined style={{ fontSize: 22, cursor: 'pointer' }} />
          </Badge>
        </Dropdown>

        <Dropdown overlay={userMenu} trigger={['click']} placement="bottomRight" arrow>
          <Avatar
            size={40}
            icon={<UserOutlined />}
            style={{ cursor: 'pointer', backgroundColor: '#ffffff', color:'#000000' }}
          />
        </Dropdown>
      </Space>
    </Header>
  );
}
