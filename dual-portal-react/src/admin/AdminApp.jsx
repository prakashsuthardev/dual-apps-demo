import { Navigate, Route, Routes } from "react-router";
import { AdminProvider } from "./AdminContext.jsx";
import AdminLogin from "./AdminLogin.jsx";
import AdminDashboard from "./AdminDashboard.jsx";
import ManageAdmins from "./ManageAdmins.jsx";

export default function AdminApp() {
  return (
    <AdminProvider>
      <Routes>
        <Route path="/" element={<AdminLogin />} />
        <Route path="/dashboard" element={<AdminDashboard />} />
        <Route path="/staff" element={<ManageAdmins />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AdminProvider>
  );
}
