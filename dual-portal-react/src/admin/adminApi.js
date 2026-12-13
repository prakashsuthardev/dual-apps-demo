import axios from "axios";

// Admin REST client. Base URL comes from VITE_ADMIN_API_URL (set in docker-compose).
const api = axios.create({ baseURL: import.meta.env.VITE_ADMIN_API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("admin_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A rejected session returns the admin to sign-in. A wrong-password 401 is shown on the form instead.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isLogin = err.config?.url?.endsWith("/login");
    if (err.response?.status === 401 && !isLogin) {
      clearAdminSession();
      if (window.location.pathname !== "/admin") window.location.assign("/admin");
    }
    return Promise.reject(err);
  }
);

export const saveAdminSession = ({ token, role }) => {
  localStorage.setItem("admin_token", token);
  localStorage.setItem("admin_role", role);
};

export const clearAdminSession = () => {
  localStorage.removeItem("admin_token");
  localStorage.removeItem("admin_role");
};

export const hasAdminSession = () => Boolean(localStorage.getItem("admin_token"));
export const adminRole = () => localStorage.getItem("admin_role");

export const errorMessage = (err) => err.response?.data?.message ?? "Something went wrong. Please try again.";

export const adminApi = {
  login: (email, password) => api.post("/login", { email, password }).then((r) => r.data),
  me: () => api.get("/me").then((r) => r.data.staff),
  listUsers: () => api.get("/users").then((r) => r.data.users),
  createUser: (body) => api.post("/users", body).then((r) => r.data), // { user, tempPassword? }
  updateUser: (id, body) => api.put(`/users/${id}`, body).then((r) => r.data.user),
  deleteUser: (id) => api.delete(`/users/${id}`),
  addAmount: (id, amount) => api.patch(`/users/${id}/add-amount`, { amount }).then((r) => r.data.user),
  setLock: (id, locked) => api.patch(`/users/${id}/lock`, { locked }).then((r) => r.data.user),
  listStaff: () => api.get("/staff").then((r) => r.data.staff),
  createStaff: (body) => api.post("/staff", body).then((r) => r.data), // { staff, tempPassword? }
  updateStaff: (id, body) => api.put(`/staff/${id}`, body).then((r) => r.data.staff),
};
