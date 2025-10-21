import { Link } from 'react-router-dom'

function Home() {
  return (
    <div style={{ 
      minHeight: '100vh', 
      width: '100vw',
      backgroundColor: '#f0f2f5',
      margin: 0,
      padding: 0,
      boxSizing: 'border-box'
    }}>
      {/* Header */}
      <header style={{
        backgroundColor: '#fff',
        borderBottom: '1px solid #ddd',
        padding: '16px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <div style={{ fontSize: 24, fontWeight: 'bold', color: '#1877f2' }}>
          IoT Dashboard
        </div>
        <nav style={{ display: 'flex', gap: '16px' }}>
          <Link
            to="/signup"
            style={{
              padding: '10px 20px',
              backgroundColor: '#42b883',
              color: 'white',
              textDecoration: 'none',
              borderRadius: '6px',
              fontWeight: 'bold',
              fontSize: '16px',
              transition: 'background-color 0.2s'
            }}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#369870'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#42b883'}
          >
            Đăng ký
          </Link>
          <Link
            to="/login"
            style={{
              padding: '10px 20px',
              backgroundColor: '#1877f2',
              color: 'white',
              textDecoration: 'none',
              borderRadius: '6px',
              fontWeight: 'bold',
              fontSize: '16px',
              transition: 'background-color 0.2s'
            }}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#166fe5'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#1877f2'}
          >
            Đăng nhập
          </Link>
        </nav>
      </header>

      {/* Main Content */}
      <main style={{ 
        padding: '40px 24px',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        <div style={{
          width: '100%',
          textAlign: 'center'
        }}>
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
          
          {/* Placeholder content area */}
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
      </main>
    </div>
  )
}

export default Home
