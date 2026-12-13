import axios from "axios";

// Client REST client. Base URL comes from VITE_CLIENT_API_URL (set in docker-compose).
const api = axios.create({ baseURL: import.meta.env.VITE_CLIENT_API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("client_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On the dashboard, a 403 (locked account) or 401 (session ended) forces a logout.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    if ((status === 403 || status === 401) && window.location.pathname.startsWith("/dashboard")) {
      clearClientSession();
      setClientNotice(
        status === 403
          ? "Your account is locked. Please contact support."
          : "Your session has ended. Please sign in again."
      );
      window.location.assign("/");
    }
    return Promise.reject(err);
  }
);

export const getClientToken = () => localStorage.getItem("client_token");
export const saveClientToken = (token) => localStorage.setItem("client_token", token);
export const clearClientSession = () => localStorage.removeItem("client_token");

// A notice shown on the login page after a forced logout. Kept in sessionStorage for one visit.
export const setClientNotice = (text) => sessionStorage.setItem("client_notice", text);
export const getClientNotice = () => sessionStorage.getItem("client_notice") ?? "";
export const clearClientNotice = () => sessionStorage.removeItem("client_notice");

export const errorMessage = (err) => err.response?.data?.message ?? "Something went wrong. Please try again.";

export const clientApi = {
  login: (email, password) => api.post("/login", { email, password }).then((r) => r.data.token),
  me: () => api.get("/me").then((r) => r.data.user),
  credits: () => api.get("/credits").then((r) => r.data.credits), // newest first
};
