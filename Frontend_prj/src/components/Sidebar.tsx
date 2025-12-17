import React, { useMemo } from 'react';
import { Menu } from 'antd';
import type { MenuProps } from 'antd';
import { useLocation, Link } from 'react-router-dom';
import { getUserInfo } from '../services/auth';
import { 
  DashboardOutlined, 
  CarOutlined, 
  UserOutlined, 
  RadarChartOutlined, 
  HeatMapOutlined, 
  ScheduleOutlined, 
  BugOutlined, 
  HistoryOutlined,
  UsergroupAddOutlined 
} from '@ant-design/icons';

type MenuItem = Required<MenuProps>['items'][number];

function getItem(label: React.ReactNode, key: React.Key, icon?: React.ReactNode, children?: MenuItem[]): MenuItem {
  return { key, icon, children, label } as MenuItem;
}

interface SidebarProps {
  collapsed: boolean;
}

// 1. Định nghĩa Role Constant để tránh gõ sai
const ROLES = {
  SYSTEM_ADMIN: 'system_admin',
  ADMIN: 'admin',
  STAFF: 'staff',
  DRIVER: 'driver',
  INSPECTOR: 'inspector',
  USER: 'user'
};

const Sidebar: React.FC<SidebarProps> = ({ collapsed }) => {
  const location = useLocation();
  const userInfo = getUserInfo();
  const userRole = userInfo?.role || '';

  const menuConfig = [
    { 
      path: '/', 
      label: 'Dashboard', 
      icon: <DashboardOutlined />, 
      roles: [ROLES.SYSTEM_ADMIN, ROLES.ADMIN] 
    },

    { 
      path: '/users', 
      label: 'Quản lý Users', 
      icon: <UserOutlined />, 
      roles: [ROLES.SYSTEM_ADMIN] 
    },

    { 
      path: '/vehicles', 
      label: 'Quản lý Xe', 
      icon: <CarOutlined />, 
      roles: [ROLES.SYSTEM_ADMIN, ROLES.ADMIN] 
    },
    { 
      path: '/routes', 
      label: 'Tuyến đường', 
      icon: <HeatMapOutlined />, 
      roles: [ROLES.SYSTEM_ADMIN, ROLES.ADMIN] 
    },
    { 
      path: '/assignments', 
      label: 'Phân công', 
      icon: <ScheduleOutlined />, 
      roles: [ROLES.SYSTEM_ADMIN, ROLES.ADMIN, ROLES.STAFF] 
    },
    { 
      path: '/sensors', 
      label: 'Thiết bị IoT', 
      icon: <RadarChartOutlined />, 
      roles: [ROLES.SYSTEM_ADMIN, ROLES.ADMIN] 
    },
    { 
      path: '/incidents', 
      label: 'Sự cố', 
      icon: <BugOutlined />, 
      roles: [ROLES.SYSTEM_ADMIN, ROLES.ADMIN, ROLES.STAFF] 
    },
    
    { 
      path: '/driver/schedule', 
      label: 'Lịch trình của tôi', 
      icon: <HistoryOutlined />, 
      roles: [ROLES.DRIVER] 
    },
    { 
      path: '/driver/incident', 
      label: 'Báo cáo sự cố', 
      icon: <HistoryOutlined />, 
      roles: [ROLES.DRIVER] 
    },
    { 
      path: '/driver/report', 
      label: 'Báo cáo thiết bị', 
      icon: <HistoryOutlined />, 
      roles: [ROLES.DRIVER] 
    },

  ];

  const items: MenuItem[] = useMemo(() => {
    return menuConfig
      .filter(item => item.roles.includes(userRole)) 
      .map(item => getItem(<Link to={item.path}>{item.label}</Link>, item.path, item.icon));
  }, [userRole]);

  return (
    <Menu
      theme="dark"
      mode="inline"
      selectedKeys={[location.pathname]} 
      items={items}
    />
  );
};

export default Sidebar;