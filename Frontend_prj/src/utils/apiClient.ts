export const apiClient = async (url: string, options: RequestInit = {}) => {
  const token = localStorage.getItem("auth_token"); 

  const defaultHeaders = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  return fetch(url, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...(options.headers || {}),
    },
  });
};
