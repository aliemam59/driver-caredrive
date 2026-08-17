import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { RequireAuth } from "@/routes/RequireAuth";
import { DriverReadyRoute } from "@/routes/DriverReadyRoute";
import { Layout } from "@/components/layout/Layout";

import Login from "@/pages/Login";
import RegisterDriver from "@/pages/RegisterDriver";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import DriverHome from "@/pages/DriverHome";
import DriverTrips from "@/pages/DriverTrips";
import AvailableTrips from "@/pages/AvailableTrips";
import DriverWallet from "@/pages/DriverWallet";
import DriverProfile from "@/pages/DriverProfile";
import DriverApply from "@/pages/DriverApply";
import TripDetail from "@/pages/TripDetail";
import Settings from "@/pages/Settings";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<RegisterDriver />} />
        <Route path="/register/driver" element={<Navigate to="/register" replace />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route element={<RequireAuth />}>
          <Route element={<Layout />}>
            <Route path="/home" element={<DriverHome />} />
            <Route path="/driver-apply" element={<DriverApply />} />
            <Route path="/driver-profile" element={<DriverProfile />} />
            <Route path="/driver-profile/:id" element={<DriverProfile />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/trip/:id" element={<TripDetail />} />

            <Route element={<DriverReadyRoute />}>
              <Route path="/driver-trips" element={<DriverTrips />} />
              <Route path="/available-trips" element={<AvailableTrips />} />
              <Route path="/driver-wallet" element={<DriverWallet />} />
            </Route>
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </AuthProvider>
  );
}
