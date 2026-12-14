import { Navigate, Route, Routes } from "react-router";
import ClientLogin from "./ClientLogin.jsx";
import ClientDashboard from "./ClientDashboard.jsx";

export default function ClientApp() {
  return (
    <Routes>
      <Route path="/" element={<ClientLogin />} />
      <Route path="/dashboard" element={<ClientDashboard />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
