import { Navigate, Outlet, Route, Routes } from "react-router";
import ClientLogin from "./client/ClientLogin.jsx";
import ClientDashboard from "./client/ClientDashboard.jsx";
import { AdminProvider } from "./admin/AdminContext.jsx";
import AdminLogin from "./admin/AdminLogin.jsx";
import AdminDashboard from "./admin/AdminDashboard.jsx";
import ManageAdmins from "./admin/ManageAdmins.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<ClientLogin />} />
      <Route path="/dashboard" element={<ClientDashboard />} />

      <Route
        element={
          <AdminProvider>
            <Outlet />
          </AdminProvider>
        }
      >
        <Route path="/admin" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/staff" element={<ManageAdmins />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
