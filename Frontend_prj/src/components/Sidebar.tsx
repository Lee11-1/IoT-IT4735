import React, { useMemo } from 'react';
import { Menu } from 'antd';
import type { MenuProps } from 'antd';
import { useLocation, Link } from 'react-router-dom';
import { getUserInfo } from '../services/auth';
import { DashboardOutlined, CarOutlined, UserOutlined, RadarChartOutlined,HeatMapOutlined, UsergroupAddOutlined,ScheduleOutlined,BugOutlined } from '@ant-design/icons';

type MenuItem = Required<MenuProps>['items'][number];

function getItem(label: React.ReactNode, key: React.Key, icon?: React.ReactNode, children?: MenuItem[]): MenuItem {
  return { key, icon, children, label } as MenuItem;
}

interface SidebarProps {
  collapsed: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ collapsed }) => {
  const location = useLocation();
  const userInfo = getUserInfo();
  const userRole = userInfo?.role || '';

  const menuConfig = [
    { path: '/', label: 'Dashboard', icon: <DashboardOutlined />, roles: ['system_admin', 'admin', 'user'] },
    { path: '/users', label: 'Users', icon: <UserOutlined />, roles: ['system_admin'] },
    { path: '/vehicles', label: 'Vehicles', icon: <CarOutlined />, roles: ['system_admin', 'admin', 'user'] },
    { path: '/routes', label: 'Routes', icon: <HeatMapOutlined />, roles: ['system_admin', 'admin', 'user'] },
    { path: '/assignments', label: 'Assisgments', icon: <ScheduleOutlined />, roles: ['system_admin', 'admin'] },
    { path: '/incidents', label: 'Incidents', icon: <BugOutlined />, roles: ['system_admin', 'admin'] },
    { path: '/sensors', label: 'Sensors', icon: <RadarChartOutlined />, roles: ['system_admin', 'admin'] },
    { path: '/drivers', label: 'Drivers', icon: <UsergroupAddOutlined />, roles: [ 'admin', 'system_admin'] },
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