import React from 'react';
import MainLayout from '../layouts/MainLayout';

export default function Home() {
  return (
    <MainLayout>
      <div style={{ 
        padding: '40px 24px',
        width: '100%',
        boxSizing: 'border-box',
      }}>
        <div style={{ width: '100%', textAlign: 'center' }}>
          <h1 style={{
            fontSize: '48px',
            color: '#1d2129',
            marginBottom: '16px',
            fontWeight: 'bold'
          }}>
            Chào mừng đến với IoT Dashboard
          </h1>
          <p style={{
            fontSize: '20px',
            color: '#606770',
            marginBottom: '40px',
            lineHeight: '1.5'
          }}>
            Quản lý và giám sát các thiết bị IoT của bạn một cách dễ dàng
          </p>
          
          <div style={{
            backgroundColor: '#fff',
            borderRadius: '8px',
            padding: '40px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            border: '1px solid #ddd',
            width: '100%',
            boxSizing: 'border-box'
          }}>
            <h2 style={{
              fontSize: '24px',
              color: '#1d2129',
              marginBottom: '16px'
            }}>
              Nội dung chính
            </h2>
            <p style={{
              fontSize: '16px',
              color: '#606770',
              lineHeight: '1.6'
            }}>
              Phần body của trang home sẽ được thêm nội dung sau này...
            </p>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
