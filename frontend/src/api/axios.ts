import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.PROD
    ? "/api"
    : import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error?.response?.data?.message;
    if (error.response?.status === 401 && !error.config?.url?.includes("/auth/login"))
      window.dispatchEvent(new Event("session-ended"));
    const fields = Object.entries(error.response?.data?.errors ?? {})
      .map(([key, value]) => key + " - " + value)
      .join(". ");
    if (message) error.message = fields || message;
    return Promise.reject(error);
  },
);
