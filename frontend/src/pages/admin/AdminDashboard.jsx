import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AdminSidebar from "../../components/AdminSidebar";
import "../../styles/admin/AdminDashboard.css";
import {
  FaUserGraduate, FaDoorOpen, FaMoneyBillWave,
  FaBell,   FaFileAlt, FaUtensils, FaTools, FaExclamationCircle, FaCog
} from "react-icons/fa";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const user = JSON.parse(localStorage.getItem("user"));
  const adminName = user?.name || "Admin";
  const initials = adminName.trim().split(" ").map(p => p[0]).join("").toUpperCase().slice(0, 2);

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("http://localhost:5000/api/admin/overview", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (data.success) {
          setStats([
            { id: 1, title: "Total Students", count: data.data.totalStudents, icon: <FaUserGraduate />, bg: "#e8f2fd", color: "#4a90e2" },
            { id: 2, title: "Total Rooms", count: data.data.totalRooms, icon: <FaDoorOpen />, bg: "#e8f7ef", color: "#27ae60" },
            { id: 3, title: "Fees Collected", count: `Rs ${Number(data.data.feesCollected).toLocaleString()}`, icon: <FaMoneyBillWave />, bg: "#fef5e7", color: "#f39c12" },
            { id: 4, title: "Notifications", count: data.data.notifications, icon: <FaBell />, bg: "#f0ebff", color: "#8b5cf6" },
            { id: 5, title: "Pending Complaints", count: data.data.pendingComplaints, icon: <FaExclamationCircle />, bg: "#fbeaea", color: "#ef4444" },
          ]);
        }
      } catch (err) {
        console.error("Overview fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchOverview();
  }, []);

  const quickActions = [
    { title: "Manage Students", icon: <FaUserGraduate />, path: "/admin/manage-students" },
    { title: "Room Management", icon: <FaDoorOpen />, path: "/admin/rooms" },
    { title: "Fee Management", icon: <FaMoneyBillWave />, path: "/admin/fees" },
    { title: "Mess Management", icon: <FaUtensils />, path: "/admin/mess" },
    { title: "Notifications", icon: <FaBell />, path: "/admin/notifications" },
    { title: "Complaints", icon: <FaTools />, path: "/admin/complaints" },
    { title: "Reports", icon: <FaFileAlt />, path: "/admin/reports" },
    { title: "Settings", icon: <FaCog />, path: "/admin/settings" },
  ];

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="dashboard-main">

        {/* Header */}
        <div className="dashboard-header">
          <div className="dashboard-header-left">
            <h1 className="dashboard-title">
              Welcome back, <span className="admin-name">{adminName}</span> 👋
            </h1>
            <p className="dashboard-subtitle">Here's an overview of Dormify</p>
          </div>
          <div className="admin-avatar">{initials}</div>
        </div>

        {/* Stat Cards */}
        {loading ? (
          <p style={{ padding: "20px" }}>Loading...</p>
        ) : (
          <div className="overview-cards">
            {stats?.map((stat) => (
              <div className="a-card" key={stat.id}>
                <div className="a-card-accent" style={{ background: stat.color }}></div>
                <div className="a-card-icon-wrap" style={{ background: stat.bg }}>
                  <span style={{ color: stat.color, fontSize: "20px" }}>{stat.icon}</span>
                </div>
                <div className="a-card-info">
                  <p className="a-card-label">{stat.title}</p>
                  <h3 className="a-card-value">{stat.count}</h3>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Quick Actions */}
        <h2 className="section-title">Quick Actions</h2>
        <div className="quick-cards">
          {quickActions.map((action, i) => (
            <div className="quick-card" key={i} onClick={() => navigate(action.path)}>
              <span className="quick-card-icon" style={{ color: "#9b4d72" }}>{action.icon}</span>
              <span>{action.title}</span>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
};

export default AdminDashboard;