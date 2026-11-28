import React, { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import RequireRole from "./components/RequireRole";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import SplashScreen from "./components/SplashScreen";

import Home from "./pages/Home";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import OtpPage from "./pages/OtpPage";
import Gallery from "./pages/Gallery";
import FAQ from "./pages/FAQ";
import DashboardOptions from "./pages/dashboardoptions/DashboardOptions";
import AdminDashboard from "./pages/admin/AdminDashboard";
import StudentDashboard from "./pages/student/StudentDashboard";
import ParentDashboard from "./pages/parent/ParentDashboard";
import FeeManagement from "./pages/admin/FeeManagement";
import ManageStudents from "./pages/admin/ManageStudents";
import StudentRegistrations from "./pages/admin/StudentRegistrations";
import RoomManagement from "./pages/admin/RoomManagement";
import MessManagement from './pages/admin/MessManagement';
import Reports from "./pages/admin/Reports";
import Complaints from "./pages/admin/Complaints";
import AdminSettings from "./pages/admin/AdminSettings";
import AttendanceLogs from "./pages/admin/AttendanceLogs";
import DailyAttendance from "./pages/admin/DailyAttendance";
import AdminNotifications from "./pages/admin/AdminNotifications";
import ParentNotifications from "./pages/parent/ParentNotifications";
import RoomInfo from "./pages/student/RoomInfo";
import FeeStatus from "./pages/student/FeeStatus";
import StudentAttendance from "./pages/student/StudentAttendance";
import StudentNotifications from "./pages/student/StudentNotifications";
import MessInfo from "./pages/student/MessInfo";
import StudentProfile from "./pages/student/StudentProfile";
import StudentComplaints from "./pages/student/StudentComplaints";
import ChildInfo from "./pages/parent/ChildInfo";
import ChildFeeStatus from "./pages/parent/ChildFeeStatus";
import Attendance from "./pages/parent/Attendance";
import ParentProfile from "./pages/parent/ParentProfile";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./App.css";

function App() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 6000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="app-content fade-in">
      <Router>
        {loading && (
          <div className="splash-wrapper">
            <SplashScreen />
          </div>
        )}
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/otp" element={<OtpPage />} />

          <Route path="/gallery" element={<Gallery />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/dashboard-options" element={<DashboardOptions />} />
          <Route path="/admin-dashboard" element={<RequireRole role="admin"><AdminDashboard /></RequireRole>} />
          <Route path="/student/dashboard" element={<RequireRole role="student"><StudentDashboard /></RequireRole>} />
          <Route path="/student-dashboard" element={<RequireRole role="student"><StudentDashboard /></RequireRole>} />
          <Route path="/parent-dashboard" element={<RequireRole role="parent"><ParentDashboard /></RequireRole>} />
          <Route path="/admin/fees" element={<RequireRole role="admin"><FeeManagement /></RequireRole>} />
          <Route path="/admin/manage-students" element={<RequireRole role="admin"><ManageStudents /></RequireRole>} />
          <Route path="/admin/student-registrations" element={<RequireRole role="admin"><StudentRegistrations /></RequireRole>} />
          <Route path="/admin/mess" element={<RequireRole role="admin"><MessManagement /></RequireRole>} />
          <Route path="/admin/rooms" element={<RequireRole role="admin"><RoomManagement /></RequireRole>} />
          <Route path="/admin/complaints" element={<RequireRole role="admin"><Complaints /></RequireRole>} />
          <Route path="/admin/reports" element={<RequireRole role="admin"><Reports /></RequireRole>} />
          <Route path="/admin/settings" element={<RequireRole role="admin"><AdminSettings /></RequireRole>} />
          <Route path="/admin/geofence" element={<Navigate to="/admin/settings" replace />} />
          <Route path="/admin/attendance-logs" element={<RequireRole role="admin"><AttendanceLogs /></RequireRole>} />
          <Route path="/admin/daily-attendance" element={<RequireRole role="admin"><DailyAttendance /></RequireRole>} />
              
          <Route path="/student/room" element={<RequireRole role="student"><RoomInfo /></RequireRole>} />
          <Route path="/student/fees" element={<RequireRole role="student"><FeeStatus /></RequireRole>} />
          <Route path="/student/attendance" element={<RequireRole role="student"><StudentAttendance /></RequireRole>} />
          <Route path="/student/notifications" element={<RequireRole role="student"><StudentNotifications /></RequireRole>} />
          <Route path="/student/complaints" element={<RequireRole role="student"><StudentComplaints /></RequireRole>} />
          <Route path="/student/mess-info" element={<RequireRole role="student"><MessInfo /></RequireRole>} />
          <Route path="/student/profile" element={<RequireRole role="student"><StudentProfile /></RequireRole>} />
          <Route path="/parent/child-info" element={<RequireRole role="parent"><ChildInfo /></RequireRole>} />
          <Route path="/parent/child-fee-status" element={<RequireRole role="parent"><ChildFeeStatus /></RequireRole>} />
          <Route path="/parent/attendance" element={<RequireRole role="parent"><Attendance /></RequireRole>} />
          <Route path="/parent/profile" element={<RequireRole role="parent"><ParentProfile /></RequireRole>} />
          <Route path="/admin/notifications" element={<RequireRole role="admin"><AdminNotifications /></RequireRole>} />
          <Route path="/parent/notifications" element={<RequireRole role="parent"><ParentNotifications /></RequireRole>} />

        </Routes>
        <Footer />
        <ToastContainer position="top-right" autoClose={3000} />
      </Router>
    </div>
  );
}

export default App;

