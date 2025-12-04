// API Configuration
export const API_BASE_URL = 'http://localhost:3000'

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/users/login',
    CREATE: '/api/users/create',
    LOGOUT: '/api/users/logout',
    REFRESH: '/api/users/refresh',
    GETALL: '/api/users',
    UPDATESTATUS: '/api/users/lock-user'
  },
} as const

