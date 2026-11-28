import React from "react";
import "../../styles/DashboardOptions.css";
import { useNavigate } from "react-router-dom";

export default function SelectDashboard() {
  const navigate = useNavigate();

  return (
    <div className="select-container">
      <h1 className="title">Choose Your Dashboard</h1>
      <p className="subtitle">Select your portal to continue</p>

      <div className="card-wrapper">

        {/* Admin */}
        <div className="glass-card" onClick={() => navigate("/admin-dashboard")}>
          <div className="icon-circle admin"></div>
          <h3>Admin Dashboard</h3>
          <p>Monitor All Hostel Operations in One Place </p>
        </div>

        {/* Student */}
        <div className="glass-card" onClick={() => navigate("/student-dashboard")}>
          <div className="icon-circle student"></div>
          <h3>Student Dashboard</h3>
          <p>Manage Your Hostel Life & Keep Parents Updated</p>
        </div>

        {/* Parent */}
        <div className="glass-card" onClick={() => navigate("/parent-dashboard")}>
          <div className="icon-circle parent"></div>
          <h3>Parent Dashboard</h3>
          <p>Track your Child's Info & Activity </p>
        </div>

      </div>
    </div>
  );
}