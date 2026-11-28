import React, { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  FaBars, FaTimes, FaHome, FaBed, FaMoneyBill, FaBell,
  FaUser, FaTools, FaSignOutAlt, FaCheckCircle, FaTachometerAlt,
  FaEye, FaEyeSlash
} from "react-icons/fa";
import "../components/StudentSidebar.css";

const StudentSidebar = () => {
  const [open, setOpen] = useState(() => window.innerWidth > 768);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 768);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [changing, setChanging] = useState(false);
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user"));
  const token = localStorage.getItem("token");
  const userName = user?.name || "Student";
  const initials = userName.trim().split(" ").map(p => p[0]).join("").toUpperCase().slice(0, 2);

  useEffect(() => {
    fetchUnreadCount();
    if (user && user.must_change_password) {
      setShowChangePassword(true);
    }
  }, []);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 768;
      setIsMobile(mobile);
      if (mobile) setOpen(false);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const closeOnMobile = () => {
    if (isMobile) setOpen(false);
  };

  const fetchUnreadCount = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/notifications/unread-count", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setUnreadCount(data.count);
    } catch (err) {
      console.error("Unread count error:", err);
    }
  };

  const handleLogout = () => {
    closeOnMobile();
    localStorage.clear();
    navigate("/login");
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      alert("New passwords do not match");
      return;
    }

    setChanging(true);

    try {
      const res = await fetch("http://localhost:5000/api/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          oldPassword,
          newPassword,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        const updatedUser = { ...user, must_change_password: false };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        setShowChangePassword(false);
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
        alert("Password changed successfully!");
      } else {
        alert(data.message || "Failed to change password");
      }
    } catch (err) {
      alert("Server error");
    } finally {
      setChanging(false);
    }
  };

  return (
    <>
      {showChangePassword && (
        <div className="change-password-overlay">
          <div className="change-password-box">
            <h2>Change Your Password</h2>
            <p>This is your first login. Please set a new password.</p>
            <p className="change-password-hint">Your current password is your roll number.</p>

            <form onSubmit={handleChangePassword}>
              <label>Current Password</label>
              <div className="cp-input-wrap">
                <input
                  type={showOldPassword ? "text" : "password"}
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="cp-eye-btn"
                  onClick={() => setShowOldPassword(!showOldPassword)}
                >
                  {showOldPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>

              <label>New Password</label>
              <div className="cp-input-wrap">
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="cp-eye-btn"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                >
                  {showNewPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>

              <label>Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />

              <button type="submit" className="cp-submit-btn" disabled={changing}>
                {changing ? "Saving..." : "Save New Password"}
              </button>
            </form>
          </div>
        </div>
      )}

      {isMobile && open && (
        <div className="student-sidebar-backdrop" onClick={() => setOpen(false)} />
      )}

      {isMobile && !open && (
        <button
          type="button"
          className="student-mobile-menu-btn"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
        >
          <FaBars />
        </button>
      )}

    <div className={`student-sidebar${open ? " open" : ""}${isMobile ? " mobile" : ""}`}>
      <div className="student-top">
        <h2 className="student-logo">{open && "Student Panel"}</h2>
        <button
          type="button"
          className="student-toggle"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {isMobile && open ? <FaTimes /> : <FaBars />}
        </button>
      </div>

      {/* User Info */}
      {open && (
        <div className="student-user-info">
          <div className="student-avatar">{initials}</div>
          <div>
            <span className="student-user-name">{userName}</span>
            <small className="student-user-role">Student</small>
          </div>
        </div>
      )}

      {/* Menu */}
      <nav className="student-menu">

        {open && <small className="menu-section-label">OVERVIEW</small>}

        <NavLink to="/student/dashboard" className="student-item" onClick={closeOnMobile}>
          <FaTachometerAlt />
          {open && <span>Dashboard</span>}
        </NavLink>

        <NavLink to="/student/room" className="student-item" onClick={closeOnMobile}>
          <FaBed />
          {open && <span>Room Info</span>}
        </NavLink>

        <NavLink to="/student/fees" className="student-item" onClick={closeOnMobile}>
          <FaMoneyBill />
          {open && <span>Fee Status</span>}
        </NavLink>

        {open && <small className="menu-section-label">ACTIVITY</small>}

        <NavLink to="/student/complaints" className="student-item" onClick={closeOnMobile}>
          <FaTools />
          {open && <span>Complaints</span>}
        </NavLink>

        <NavLink to="/student/notifications" className="student-item" onClick={closeOnMobile}>
          <div style={{ position: "relative", display: "inline-block" }}>
            <FaBell />
            {unreadCount > 0 && (
              <span style={{
                position: "absolute",
                top: "-8px",
                left: "12px",
                background: "#e53935",
                color: "white",
                borderRadius: "50%",
                width: "17px",
                height: "17px",
                fontSize: "10px",
                fontWeight: "600",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "2px solid white"
              }}>
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </div>
          {open && <span>Notifications</span>}
        </NavLink>

        <NavLink to="/student/attendance" className="student-item" onClick={closeOnMobile}>
          <FaCheckCircle />
          {open && <span>Attendance</span>}
        </NavLink>

        <NavLink to="/student/mess-info" className="student-item" onClick={closeOnMobile}>
          <FaHome />
          {open && <span>Mess Info</span>}
        </NavLink>

        {open && <small className="menu-section-label">ACCOUNT</small>}

        <NavLink to="/student/profile" className="student-item" onClick={closeOnMobile}>
          <FaUser />
          {open && <span>Profile</span>}
        </NavLink>

      </nav>

      {/* Logout */}
      <div className="student-logout" onClick={handleLogout}>
        <FaSignOutAlt />
        {open && <span>Logout</span>}
      </div>

    </div>
    </>
  );
};

export default StudentSidebar;