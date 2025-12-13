// API Configuration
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
    /* ===== BUS ===== */
    ADDBUS: '/api/transport/buses',              
    LIST: '/api/transport/buses',               
    UPDATE: (id: number) => `/api/transport/buses/${id}`, 
    DELETE: (id: number) => `/api/transport/buses/${id}`, 

    /* ===== ROUTE ===== */
    ADDROUTE: '/api/transport/routes',            
    ROUTES: '/api/transport/routes',              
    UPDATE_ROUTE: (id: number) => `/api/transport/routes/${id}`, 
    DELETE_ROUTE: (id: number) => `/api/transport/routes/${id}`, 

    /* ===== ASSIGNMENT ===== */
    ASSIGN: '/api/transport/assignments',         
    ASSIGNMENTS: '/api/transport/assignments',   
    UPDATE_ASSIGNMENT_STATUS: (id: number) =>
      `/api/transport/assignments/${id}/status`, 
    DELETE_ASSIGNMENT: (id: number) =>
      `/api/transport/assignments/${id}`,        

    /* ===== DRIVER ===== */
    SESSION: '/api/transport/my-session',         

    /* ===== INCIDENT ===== */
    INCIDENT: '/api/transport/incidents',       
    INCIDENTS: '/api/transport/incidents',        
    UPDATE_INCIDENT: (id: number) =>
      `/api/transport/incidents/${id}/status`,   
  },
  PASSENGER: {
    COUNT:  `/api/passengers/count`, 
    HISTORY: `/api/passengers/history`,
  },
} as const;
