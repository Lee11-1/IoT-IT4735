import React, { useState } from 'react';
import { Layout, Breadcrumb, theme } from 'antd';
import Sidebar from '../components/Sidebar';
import AppHeader from '../components/Header';
import AppFooter from '../components/Footer';
import { useLocation } from 'react-router-dom';

const { Content, Sider } = Layout;

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();

  const location = useLocation();
  const pathSnippets = location.pathname.split('/').filter(i => i);
  const breadcrumbItems = pathSnippets.length
    ? pathSnippets.map((snippet, index) => ({
        title: snippet.charAt(0).toUpperCase() + snippet.slice(1),
      }))
    : [{ title: 'Home' }];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider collapsible collapsed={collapsed} onCollapse={(value) => setCollapsed(value)}>
        <div
          style={{
            height: 64,
            margin: 16,
            background: '#ffffff',
            color: 'white',
            fontSize: 24,
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 80,
          }}
          >
          <img
            src="/logo.png"
            alt="Logo"
            style={{
              width: '100%',
              height: 'auto',
              objectFit: 'contain',
              transition: 'all 0.3s ease',
            }}
          />
                </div>
        <Sidebar collapsed={collapsed} />
      </Sider>

      <Layout>
        <AppHeader />
        <Content style={{ margin: '0 16px' }}>
          <Breadcrumb style={{ margin: '16px 0' }} items={breadcrumbItems} />
          <div
            style={{
              padding: 24,
              minHeight: 360,
              background: colorBgContainer,
              borderRadius: borderRadiusLG,
            }}
          >
            {children}
          </div>
        </Content>
        <AppFooter />
      </Layout>
    </Layout>
  );
}
