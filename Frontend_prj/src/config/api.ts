export const API_BASE_URL = 'http://localhost:3000';

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/users/login',
    CREATE: '/api/users/create',
    LOGOUT: '/api/users/logout',
    REFRESH: '/api/users/refresh',
    GETALL: '/api/users',
    UPDATESTATUS: '/api/users/lock-user',
    UPDATEUSER: `/api/users/update`,
  },

  BUS: {
    ADDBUS: '/api/transport/buses',              
    LIST: '/api/transport/buses',               
    UPDATE: (id: number) => `/api/transport/buses/${id}`, 
    DELETE: (id: number) => `/api/transport/buses/${id}`, 

    ADDROUTE: '/api/transport/routes',            
    ROUTES: '/api/transport/routes',              
    UPDATE_ROUTE: (id: number) => `/api/transport/routes/${id}`, 
    DELETE_ROUTE: (id: number) => `/api/transport/routes/${id}`, 

    ASSIGN: '/api/transport/assignments',         
    ASSIGNMENTS: '/api/transport/assignments',   
    UPDATE_ASSIGNMENT_STATUS: (id: number) =>
      `/api/transport/assignments/${id}/status`, 
    DELETE_ASSIGNMENT: (id: number) =>
      `/api/transport/assignments/${id}`,        
    SESSION: '/api/transport/my-sessions',         
    INCIDENT: '/api/transport/incidents',       
    INCIDENTS: '/api/transport/incidents',        
    UPDATE_INCIDENT: (id: number) =>
      `/api/transport/incidents/${id}/status`,   
  },
  PASSENGER: {
    COUNT:  `/api/passengers/count`, 
    HISTORY: `/api/passengers/history`,
  },
  DEVICE: {
    REGISTER: `/api/devices/register`,
    LIST: `/api/devices/list`,
    RESTART: (id: number) => `/api/devices/${id}/restart`,
    OTA: `/api/devices/ota`,
    REPORT: `/api/devices/report-error`
  },
  DOOR:{
    OPEN: '/mqtt/door/open',
    CLOSE: '/mqtt/door/close',
    APPROVE: '/mqtt/device/approve'
  }

} as const;
