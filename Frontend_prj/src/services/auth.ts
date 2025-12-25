import { API_BASE_URL, API_ENDPOINTS } from '../config/api'
import { apiClient } from "../utils/apiClient";
export type Credentials = {
  email: string
  password: string
}

export type RegisterData = {
  id?: number;
  employee_code?: string;
  email: string;
  phone?: string;
  password?: string;
  full_name?: string;
  avatar_url?: string;
  role: string;
  is_locked?: boolean;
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
    const response = await apiClient(`${API_BASE_URL}${API_ENDPOINTS.AUTH.LOGIN}`, {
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

export async function create(userData: RegisterData): Promise<{ success: boolean; message?: string }> {
const { employee_code, email, phone, password, full_name, avatar_url, role, is_locked,
} = userData;

try {
  const response = await apiClient(`${API_BASE_URL}${API_ENDPOINTS.AUTH.CREATE}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      employee_code,
      email,
      phone,
      password,
      full_name,
      avatar_url,
      role,
      is_locked,
    }),
  });

  const data = await response.json();

  if (response.ok) {
    return { success: true };
  } else {
    return {
      success: false,
      message: data.message || "Tạo user thất bại",
    };
  }
} catch (error) {
  console.error("Create user error:", error);
  return { success: false, message: "Lỗi kết nối đến server" };
}
}
export async function updateUserInfo(
  userData: RegisterData
): Promise<{ success: boolean; message?: string }> {

  const {id, employee_code, email, phone, password, full_name, avatar_url, role, is_locked,
  } = userData;

  try {
    const res = await apiClient(
      `${API_BASE_URL}${API_ENDPOINTS.AUTH.UPDATEUSER}`,
      {
        method: "POST", 
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({id, employee_code, email, phone, full_name, role, is_locked, avatar_url,
          ...(password ? { password } : {}), 
        }),
      }
    );

    const data = await res.json();

    if (!res.ok) {
      return {
        success: false,
        message: data?.message || "Cập nhật người dùng thất bại",
      };
    }

    return {
      success: true,
      message: data?.message || "Cập nhật thành công",
    };
  } catch (error: any) {
    console.error("updateUserInfo error:", error);
    return {
      success: false,
      message: error?.message || "Lỗi hệ thống",
    };
  }
}

export const fetchUsers = async (page: number, limit: number, filters: any = {} ) => {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      ...filters
    });

    const res = await apiClient(`${API_BASE_URL}${API_ENDPOINTS.AUTH.GETALL}`, {
      method: "GET",
    });

    return res.json();
};

export const updateStatus = async ( targetUserId: number, isLocked: boolean) => {
  const res = await apiClient(`${API_BASE_URL}${API_ENDPOINTS.AUTH.UPDATESTATUS}`, {
    method: "POST",
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ targetUserId, isLocked}),
  });


  return res.json();
};
export function getToken(): string | null {
  return localStorage.getItem('auth_token');
}



