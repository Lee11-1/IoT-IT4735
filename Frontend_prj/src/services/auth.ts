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

export type AuthResponse = {
  success: boolean
  token?: string
  message?: string
}

export async function authenticate(credentials: Credentials): Promise<{ success: boolean; message?: string }> {
  const { email, password } = credentials

  try {
    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.AUTH.LOGIN}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    })

    const data: AuthResponse = await response.json()

    if (data.success && data.token) {
      localStorage.setItem('auth_token', data.token)
      return { success: true }
    } else {
      localStorage.removeItem('auth_token')
      return { success: false, message: data.message || 'Đăng nhập thất bại' }
    }
  } catch (error) {
    console.error('Login error:', error)
    localStorage.removeItem('auth_token')
    return { success: false, message: 'Lỗi kết nối đến server' }
  }
}

export function isAuthenticated(): boolean {
  return Boolean(localStorage.getItem('auth_token'))
}

export function logout(): void {
  localStorage.removeItem('auth_token')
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

    const data: AuthResponse = await response.json()

    if (data.success) {
      return { success: true }
    } else {
      return { success: false, message: data.message || 'Đăng ký thất bại' }
    }
  } catch (error) {
    console.error('Register error:', error)
    return { success: false, message: 'Lỗi kết nối đến server ' }
  }
}



