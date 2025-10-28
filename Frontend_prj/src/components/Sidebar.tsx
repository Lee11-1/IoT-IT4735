import React from 'react';
import { Menu } from 'antd';
import type { MenuProps } from 'antd';
import { useLocation, Link } from 'react-router-dom';

type MenuItem = Required<MenuProps>['items'][number];

function getItem(label: React.ReactNode, key: React.Key, icon?: React.ReactNode, children?: MenuItem[]): MenuItem {
  return { key, icon, children, label } as MenuItem;
}

// Menu items, dùng Link để chuyển trang
const items: MenuItem[] = [
  getItem(<Link to="/">Dashboard</Link>, '/'),
  getItem(<Link to="/passenger-count">Passenger Count</Link>, '/passenger-count'),
  getItem(<Link to="/revenue">Revenue</Link>, '/revenue'),
  getItem(<Link to="/destination">Destination</Link>, '/destination'),
  getItem(<Link to="/vehicle">Vehicle</Link>, '/vehicle'),
];

interface SidebarProps {
  collapsed: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ collapsed }) => {
  const location = useLocation();

  return (
    <Menu
      theme="dark"
      mode="inline"
      selectedKeys={[location.pathname]}  // highlight theo route hiện tại
      items={items}
    />
  );
};

export default Sidebar;
