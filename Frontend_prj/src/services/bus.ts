import { API_BASE_URL, API_ENDPOINTS } from '../config/api';
import { getToken } from './auth';
const getAuthHeaders = () => {
  const token = getToken()   
  if (!token) {
    console.error("!!! CẢNH BÁO: Không tìm thấy Token. Request sẽ bị từ chối (401). Hãy Đăng nhập lại!");
  }
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : '',
  };
};

/* ================= TYPES ================= */

export type BusData = {
  license_plate: string;
  iot_device_id?: string;
  capacity: number;
};

export type RouteData = {
  route_name: string;
  start_point: string;
  end_point: string;
  estimated_duration: number;
  stops: string[];
};

export type AssignmentData = {
  driver_id: number;
  bus_id: number;
  route_id: number;
  start_time: string;
  end_time: string;
};

export type IncidentData = {
  assignment_id: number;
  type: string;
  description?: string;
  severity: 'low' | 'medium' | 'high';
};

/* ================= BUS APIs ================= */

// Thêm xe
export const addBus = async (data: BusData) => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.ADDBUS}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  return res.json();
};

// Danh sách xe
export const getAllBuses = async () => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.LIST}`, {
    headers: getAuthHeaders(),
  });
  return res.json();
};

// Cập nhật xe
export const updateBus = async (busId: number, data: Partial<BusData>) => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.UPDATE(busId)}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  return res.json();
};

//  Xóa xe
export const deleteBus = async (busId: number) => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.DELETE(busId)}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  return res.json();
};

/* ================= ROUTE APIs ================= */

//  Thêm tuyến
export const createRoute = async (data: RouteData) => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.ADDROUTE}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  return res.json();
};

//  Danh sách tuyến
export const getAllRoutes = async () => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.ROUTES}`, {
    headers: getAuthHeaders(),
  });
  return res.json();
};

// Cập nhật tuyến
export const updateRoute = async (routeId: number, data: Partial<RouteData>) => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.UPDATE_ROUTE(routeId)}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  return res.json();
};

// Xóa tuyến
export const deleteRoute = async (routeId: number) => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.DELETE_ROUTE(routeId)}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  return res.json();
};

/* ================= ASSIGNMENT APIs ================= */

// Phân công tài xế
export const assignDriver = async (data: AssignmentData) => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.ASSIGN}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  return res.json();
};

// Danh sách phân công
export const getAllAssignments = async () => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.ASSIGNMENTS}`, {
    headers: getAuthHeaders(),
  });
  return res.json();
};

export const updateAssignment = async (id: number, data: any) => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.ASSIGNMENTS}/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  return res.json();
};

// Xóa phân công
export const deleteAssignment = async (assignmentId: number) => {
  const res = await fetch(
    `${API_BASE_URL}${API_ENDPOINTS.BUS.DELETE_ASSIGNMENT(assignmentId)}`,
    {
      method: 'DELETE',
      headers: getAuthHeaders(),
    }
  );
  return res.json();
};

/* ================= DRIVER ================= */

// Tài xế xem lịch chạy của mình
export const getMySessions = async () => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.SESSION}`, {
    headers: getAuthHeaders(),
  });
  return res.json();
};

/* ================= INCIDENT ================= */

// Báo cáo sự cố
export const reportIncident = async (data: IncidentData) => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.INCIDENT}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  return res.json();
};

// Danh sách sự cố
export const getAllIncidents = async () => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.INCIDENTS}`, {
    headers: getAuthHeaders(),
  });
  return res.json();
};

// Cập nhật trạng thái sự cố
export const updateIncidentStatus = async (id: number, status: string) => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.INCIDENT}/${id}`, { // Nếu backend dùng put /incidents/:id
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ status }),
  });
  return res.json();
};

// Xóa sự cố 
export const deleteIncident = async (id: number) => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BUS.INCIDENT}/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  return res.json();
};