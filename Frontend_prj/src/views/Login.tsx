// ...existing code...
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { authenticate } from '../services/auth'

function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    if (!email || !password) {
      setError('Vui lòng nhập email và mật khẩu')
      return
    }

    setSubmitting(true)
    try {
      const result = await authenticate({ email, password })
      if (result.success) {
        navigate('/')
      } else {
        setError(result.message || 'Thông tin đăng nhập không đúng')
      }
    } finally {
      setSubmitting(false)
    }
  }

 return (
    <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f0f2f5' }}>
      <div style={{ width: 380, maxWidth: '100%', padding: 24, boxSizing: 'border-box', border: '1px solid #ddd', borderRadius: 8, boxShadow: '0 6px 18px rgba(0,0,0,0.1)', backgroundColor: '#fff' }}>
        <h2 style={{ marginBottom: 20, textAlign: 'center', color: '#1d2129', fontSize: 24 }}>Đăng nhập</h2>
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <label style={{ display: 'block' }}> 
              <div style={{ marginBottom: 6, color: '#606770', fontWeight: 'bold' }}>Email</div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: 6,
                  border: '1px solid #979797ff',
                  color: 'black',
                  backgroundColor: 'white',
                  fontSize: 16,
                  boxSizing: 'border-box', 
                  lineHeight: 'normal',  
                  verticalAlign: 'middle'
                }}
              />
            </label>
            <label style={{ display: 'block' }}>
              <div style={{ marginBottom: 6, color: '#606770', fontWeight: 'bold' }}>Mật khẩu</div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: 6,
                  border: '1px solid #979797ff',
                  color: 'black',
                  backgroundColor: 'white',
                  fontSize: 16,
                  boxSizing: 'border-box', 
                  lineHeight: 'normal',
                  verticalAlign: 'middle'
                }}
              />
            </label>
            {error && (
              <div style={{ color: '#d93025', fontSize: 14, textAlign: 'center' }}>{error}</div>
            )}
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '12px',
                border: 'none',
                borderRadius: 6,
                backgroundColor: submitting ? '#90b8f8' : '#1877f2',
                color: 'white',
                fontSize: 18,
                fontWeight: 'bold',
                cursor: submitting ? 'not-allowed' : 'pointer',
                marginTop: 8
              }}
            >
              {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
            <div style={{ textAlign: 'center', marginTop: 16 }}>
              <span style={{ color: '#606770' }}>Chưa có tài khoản? </span>
              <Link 
                to="/signup" 
                style={{ 
                  color: '#1877f2', 
                  textDecoration: 'none', 
                  fontWeight: 'bold' 
                }}
              >
                Đăng ký
              </Link>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export default Login

