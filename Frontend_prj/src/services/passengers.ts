import { apiClient } from "../utils/apiClient";
import { API_BASE_URL, API_ENDPOINTS } from '../config/api'

export const getPassengerCount = async (vehicleId: number) => {
  const url = `${API_BASE_URL}${API_ENDPOINTS.PASSENGER.COUNT}/${vehicleId}`;
  const res = await apiClient(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  return res.json();
};

export const getPassengerHistory = async (
    bus_id: number,
    start_date: string,
    end_date: string
    ) => {
    const query = new URLSearchParams({
        bus_id: bus_id.toString(),
        start_date,
        end_date,
    }).toString();

    const url = `${API_BASE_URL}${API_ENDPOINTS.PASSENGER.HISTORY}?${query}`;

    const res = await apiClient(url, {
        method: 'GET',
        headers: {
        'Content-Type': 'application/json',
        },
    });

    return res.json();
};
