import { API_BASE_URL, API_ENDPOINTS } from '../config/api';
import { getToken } from './auth';

const getAuthHeaders = () => {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : '',
  };
};

/* --- TYPES --- */
export type DeviceType = 'gateway' | 'camera_ai' | 'counter_sensor' | 'gps_tracker';
export type DeviceStatus = 'online' | 'offline' | 'error' | 'maintenance' | 'updating';

export interface DeviceData {
  id?: number;
  hardware_id: string;
  name: string;
  type: DeviceType;
  bus_id?: number;
  firmware_version?: string;
  status?: DeviceStatus;
  calculated_status?: string; 
  last_ping?: string;
  license_plate?: string; 
  config?: any;
}

// FC-04-03: Lấy danh sách thiết bị (Dashboard)
export const getAllDevices = async () => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.DEVICE.LIST}`, { // Sửa lại path nếu config khác
    headers: getAuthHeaders(),
  });
  return res.json();
};

// FC-04-01: Đăng ký/Thêm thiết bị
export const registerDevice = async (data: DeviceData) => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.DEVICE.REGISTER}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  return res.json();
};

// FC-04-05: Khởi động lại thiết bị
export const restartDevice = async (id: number) => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.DEVICE.RESTART(id)}`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  return res.json();
};

// FC-04-02: Cập nhật Firmware (OTA)
export const triggerOTA = async (deviceId: number, version: string, url: string) => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.DEVICE.OTA}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ device_id: deviceId, target_version: version, firmware_url: url }),
  });
  return res.json();
};

// FC-04-04: Báo lỗi thiết bị
export const reportDeviceError = async (deviceId: number, description: string) => {
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.DEVICE.REPORT}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ device_id: deviceId, description }),
  });
  return res.json();
};