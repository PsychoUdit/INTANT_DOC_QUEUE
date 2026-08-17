import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { LandingPage } from "@/pages/landing";
import { ClinicPage } from "@/pages/clinic";
import { JoinPage } from "@/pages/join";
import { TokenPage } from "@/pages/token";
import { StaffGate, isStaffAuthed } from "@/pages/staff-gate";
import { StaffDashboard } from "@/pages/staff-dashboard";
import { useEffect, useState, type ReactNode } from "react";

function RequireStaff({ children }: { children: ReactNode }) {
  const [authed, setAuthed] = useState(isStaffAuthed());
  useEffect(() => {
    setAuthed(isStaffAuthed());
  }, []);
  if (!authed) return <Navigate to="/staff" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/clinic/:slug" element={<ClinicPage />} />
        <Route path="/clinic/:slug/join" element={<JoinPage />} />
        <Route path="/queue/:id" element={<TokenPage />} />
        <Route path="/staff" element={<StaffGate />} />
        <Route
          path="/staff/dashboard"
          element={
            <RequireStaff>
              <StaffDashboard />
            </RequireStaff>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}