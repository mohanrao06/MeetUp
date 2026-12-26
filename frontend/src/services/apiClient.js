import axios from "axios";

const apiClient = axios.create({
  timeout: 15000,
  baseURL: `${import.meta.env.VITE_BACKEND_URL || "http://localhost:3000"}/api/v1/users`,
});

export default apiClient;
