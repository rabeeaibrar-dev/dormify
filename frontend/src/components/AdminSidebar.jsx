import React, { useState, useEffect } from "react";

import { NavLink, useNavigate } from "react-router-dom";

import {

  FaBars,

  FaTimes,

  FaHome,

  FaUsers,

  FaBed,

  FaMoneyBill,

  FaBell,

  FaChartBar,

  FaSignOutAlt,

  FaUtensils,

  FaTools,

  FaUser,

  FaClipboardList,

  FaCalendarCheck,

  FaCog,

  FaUserPlus

} from "react-icons/fa";

import "./AdminSidebar.css";



const AdminSidebar = () => {

  const navigate = useNavigate();

  const [open, setOpen] = useState(() => window.innerWidth > 768);

  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 768);

  const [unreadCount, setUnreadCount] = useState(0);



  const user = JSON.parse(localStorage.getItem("user"));

  const token = localStorage.getItem("token");

  const userName = user?.name || "Admin";



  useEffect(() => {

    fetchUnreadCount();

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



  const closeOnMobile = () => {

    if (isMobile) setOpen(false);

  };



  const handleLogout = () => {

    closeOnMobile();

    localStorage.clear();

    navigate("/login");

  };



  return (

    <>

      {isMobile && open && (

        <div className="admin-sidebar-backdrop" onClick={() => setOpen(false)} />

      )}



      {isMobile && !open && (

        <button

          type="button"

          className="admin-mobile-menu-btn"

          onClick={() => setOpen(true)}

          aria-label="Open menu"

        >

          <FaBars />

        </button>

      )}



      <div className={`sidebar ${open ? "open active" : ""}${isMobile ? " mobile" : ""}`}>

        <div className="top-section">

          <h2 className="logo">{open && "Admin Panel"}</h2>

          <button

            type="button"

            className="toggle-btn"

            onClick={() => setOpen(!open)}

            aria-label={open ? "Close menu" : "Open menu"}

          >

            {isMobile && open ? <FaTimes /> : <FaBars />}

          </button>

        </div>



        {open && (

          <div className="admin-user-info">

            <FaUser className="admin-user-icon" />

            <span className="admin-user-name">{userName}</span>

          </div>

        )}



        <nav className="menu">

          <NavLink to="/admin-dashboard" className="menu-item" onClick={closeOnMobile}>

            <FaHome />

            {open && <span>Dashboard</span>}

          </NavLink>



          <NavLink to="/admin/manage-students" className="menu-item" onClick={closeOnMobile}>

            <FaUsers />

            {open && <span>Manage Students</span>}

          </NavLink>



          <NavLink to="/admin/student-registrations" className="menu-item" onClick={closeOnMobile}>

            <FaUserPlus />

            {open && <span>Student Registrations</span>}

          </NavLink>



          <NavLink to="/admin/rooms" className="menu-item" onClick={closeOnMobile}>

            <FaBed />

            {open && <span>Room Management</span>}

          </NavLink>



          <NavLink to="/admin/fees" className="menu-item" onClick={closeOnMobile}>

            <FaMoneyBill />

            {open && <span>Fee Management</span>}

          </NavLink>



          <NavLink to="/admin/mess" className="menu-item" onClick={closeOnMobile}>

            <FaUtensils />

            {open && <span>Mess Management</span>}

          </NavLink>



          <NavLink to="/admin/notifications" className="menu-item" onClick={closeOnMobile}>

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



          <NavLink to="/admin/reports" className="menu-item" onClick={closeOnMobile}>

            <FaChartBar />

            {open && <span>Reports</span>}

          </NavLink>



          <NavLink to="/admin/complaints" className="menu-item" onClick={closeOnMobile}>

            <FaTools />

            {open && <span>Complaints & Maintenance</span>}

          </NavLink>



          <NavLink to="/admin/daily-attendance" className="menu-item" onClick={closeOnMobile}>

            <FaCalendarCheck />

            {open && <span>Daily Attendance</span>}

          </NavLink>



          <NavLink to="/admin/attendance-logs" className="menu-item" onClick={closeOnMobile}>

            <FaClipboardList />

            {open && <span>Attendance Logs</span>}

          </NavLink>



          <NavLink to="/admin/settings" className="menu-item" onClick={closeOnMobile}>

            <FaCog />

            {open && <span>Settings</span>}

          </NavLink>



          <div className="menu-item logout" onClick={handleLogout}>

            <FaSignOutAlt />

            {open && <span>Logout</span>}

          </div>

        </nav>

      </div>

    </>

  );

};



export default AdminSidebar;

