import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { register, type RegisterData } from '../services/auth'

function Signup() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    // Validation
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.password) {
      setError('Vui lòng điền đầy đủ thông tin')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp')
      return
    }

    if (formData.password.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự')
      return
    }

    setSubmitting(true)
    try {
      const registerData: RegisterData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password
      }
      
      const result = await register(registerData)
      if (result.success) {
        navigate('/login')
      } else {
        setError(result.message || 'Đăng ký thất bại')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f0f2f5' }}>
      <div style={{ width: 380, maxWidth: '100%', padding: 24, boxSizing: 'border-box', border: '1px solid #ddd', borderRadius: 8, boxShadow: '0 6px 18px rgba(0,0,0,0.1)', backgroundColor: '#fff' }}>
        <h2 style={{ marginBottom: 20, textAlign: 'center', color: '#1d2129', fontSize: 24 }}>Đăng ký</h2>
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', gap: 12 }}>
              <label style={{ display: 'block', flex: 1 }}> 
                <div style={{ marginBottom: 6, color: '#606770', fontWeight: 'bold' }}>Họ</div>
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  placeholder="Họ"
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
              <label style={{ display: 'block', flex: 1 }}>
                <div style={{ marginBottom: 6, color: '#606770', fontWeight: 'bold' }}>Tên</div>
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  placeholder="Tên"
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
            </div>
            <label style={{ display: 'block' }}> 
              <div style={{ marginBottom: 6, color: '#606770', fontWeight: 'bold' }}>Email</div>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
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
                name="password"
                value={formData.password}
                onChange={handleInputChange}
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
            <label style={{ display: 'block' }}>
              <div style={{ marginBottom: 6, color: '#606770', fontWeight: 'bold' }}>Xác nhận mật khẩu</div>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleInputChange}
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
              {submitting ? 'Đang đăng ký...' : 'Đăng ký'}
            </button>
            <div style={{ textAlign: 'center', marginTop: 16 }}>
              <span style={{ color: '#606770' }}>Đã có tài khoản? </span>
              <Link 
                to="/login" 
                style={{ 
                  color: '#1877f2', 
                  textDecoration: 'none', 
                  fontWeight: 'bold' 
                }}
              >
                Đăng nhập
              </Link>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export default Signup

