import { API_BASE_URL, API_ENDPOINTS } from '../config/api'

export type Credentials = {
  email: string
  password: string
}

export type RegisterData = {
  firstName: string
  lastName: string
  email: string
  password: string
}

export type UserInfo = {
  id: string
  name: string
  role: string
}

export type AuthResponse = {
  message: string
  token?: string
  user?: UserInfo
}

export async function authenticate(credentials: Credentials): Promise<{ success: boolean; message?: string }> {
  const { email, password } = credentials
  const identifier = email

  try {
    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.AUTH.LOGIN}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ identifier, password }),
    })

    const data: AuthResponse = await response.json()

    // Kiểm tra thành công dựa trên sự có mặt của token và status code
    if (response.ok && data.token) {
      localStorage.setItem('auth_token', data.token)
      if (data.user) {
        localStorage.setItem('user_info', JSON.stringify(data.user))
      }
      return { success: true }
    } else {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('user_info')
      return { success: false, message: data.message || 'Đăng nhập thất bại' }
    }
  } catch (error) {
    console.error('Login error:', error)
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user_info')
    return { success: false, message: 'Lỗi kết nối đến server' }
  }
}

export function isAuthenticated(): boolean {
  return Boolean(localStorage.getItem('auth_token'))
}

export function logout(): void {
  localStorage.removeItem('auth_token')
  localStorage.removeItem('user_info')
}

export function getUserInfo(): UserInfo | null {
  const userInfoStr = localStorage.getItem('user_info')
  if (userInfoStr) {
    try {
      return JSON.parse(userInfoStr)
    } catch {
      return null
    }
  }
  return null
}

export async function register(userData: RegisterData): Promise<{ success: boolean; message?: string }> {
  const { firstName, lastName, email, password } = userData

  try {
    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.AUTH.REGISTER}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ firstName, lastName, email, password }),
    })

    const data = await response.json()

    if (response.ok) {
      return { success: true }
    } else {
      return { success: false, message: data.message || 'Đăng ký thất bại' }
    }
  } catch (error) {
    console.error('Register error:', error)
    return { success: false, message: 'Lỗi kết nối đến server ' }
  }
}



