import React, { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  FaBars, FaTimes, FaMoneyBill, FaBell,
  FaUser, FaSignOutAlt, FaChild, FaCalendarCheck
} from "react-icons/fa";
import socket from "../socket";
import "./ParentSidebar.css";

const ParentSidebar = () => {
  const [open, setOpen] = useState(() => window.innerWidth > 768);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 768);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user"));
  const parentName = user?.name || "Parent";
  const initials = parentName.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();

  const fetchUnreadCount = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/notifications/unread-count", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      const data = await res.json();
      if (res.ok) setUnreadCount(data.count);
    } catch (err) {
      console.error("Unread count error:", err);
    }
  };

  useEffect(() => {
    fetchUnreadCount();
    socket.connect();

    socket.on("parentNotification", () => {
      fetchUnreadCount();
    });

    return () => {
      socket.off("parentNotification");
    };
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

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <>
      {isMobile && open && (
        <div className="parent-sidebar-backdrop" onClick={() => setOpen(false)} />
      )}

      {isMobile && !open && (
        <button
          type="button"
          className="parent-mobile-menu-btn"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
        >
          <FaBars />
        </button>
      )}

      <div className={`parent-sidebar${open ? " open" : ""}${isMobile ? " mobile" : ""}`}>
      <div className="parent-top">
        {open && <h2 className="parent-logo">Parent Panel</h2>}
        <button
          type="button"
          className="parent-toggle"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {isMobile && open ? <FaTimes /> : <FaBars />}
        </button>
      </div>

      {open && (
        <div className="parent-user">
          <div className="parent-avatar">{initials}</div>
          <div className="parent-user-text">
            <p>{parentName}</p>
            <span>View only</span>
          </div>
        </div>
      )}

      <nav className="parent-menu">
        {open && <div className="parent-section">Overview</div>}

        <NavLink to="/parent/child-info" className="parent-item" onClick={closeOnMobile}>
          <FaChild />
          {open && <span>Child Info</span>}
        </NavLink>

        <NavLink to="/parent/child-fee-status" className="parent-item" onClick={closeOnMobile}>
          <FaMoneyBill />
          {open && <span>Fee Status</span>}
        </NavLink>

        {open && <div className="parent-divider" />}
        {open && <div className="parent-section">Activity</div>}

        <NavLink to="/parent/notifications" className="parent-item" onClick={closeOnMobile}>
          <FaBell />
          {open && <span>Notifications</span>}
          {open && unreadCount > 0 && <span className="parent-notif">{unreadCount}</span>}
        </NavLink>

        <NavLink to="/parent/attendance" className="parent-item" onClick={closeOnMobile}>
          <FaCalendarCheck />
          {open && <span>Attendance</span>}
        </NavLink>

        {open && <div className="parent-divider" />}
        {open && <div className="parent-section">Account</div>}

        <NavLink to="/parent/profile" className="parent-item" onClick={closeOnMobile}>
          <FaUser />
          {open && <span>Profile</span>}
        </NavLink>
      </nav>

      <div className="parent-logout" onClick={() => { closeOnMobile(); handleLogout(); }}>
        <FaSignOutAlt />
        {open && <span>Logout</span>}
      </div>
    </div>
    </>
  );
};

export default ParentSidebar;
