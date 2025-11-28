// API Configuration
export const API_BASE_URL = 'http://localhost:3000'

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/users/login',
    REGISTER: '/api/users/create',
    LOGOUT: '/api/users/logout',
    REFRESH: '/api/users/refresh',
  },
} as const

