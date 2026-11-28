import React, { useState, useEffect } from "react";
import StudentSidebar from "../../components/StudentSidebar";
import socket from "../../socket";
import "../../styles/student/StudentNotifications.css";

const StudentNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // 📥 FETCH STUDENT NOTIFICATIONS
  const fetchNotifications = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/notifications/student", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      const data = await res.json();
      setNotifications(data);
    } catch (err) {
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  // 🔌 SOCKET LISTENER — real time
  useEffect(() => {
    socket.connect();
    fetchNotifications();

    socket.on("notification", () => {
      fetchNotifications();
    });

    return () => {
      socket.off("notification");
      socket.disconnect();
    };
  }, []);

  // ✅ MARK ALL AS READ
  const markAllRead = async () => {
    try {
      await fetch("http://localhost:5000/api/notifications/read", {
        method: "PUT",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      fetchNotifications();
    } catch (err) {
      console.error("Mark read error:", err);
    }
  };

  return (
    <div className="notif-layout">
      <StudentSidebar />

      <div className="notif-main">
        <div className="notif-header">
          <h2>Notifications</h2>
          <p>Stay updated with your hostel activities</p>
        </div>

        {/* MARK ALL READ */}
        {notifications.length > 0 && (
          <button className="mark-read-btn" onClick={markAllRead}>
            Mark All as Read
          </button>
        )}

        {/* LIST */}
        {loading ? (
          <p style={{ padding: "20px" }}>Loading...</p>
        ) : notifications.length === 0 ? (
          <p className="empty">No notifications yet</p>
        ) : (
          <div className="notif-list">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`notif-card ${n.status === "Read" ? "read" : "unread"}`}
              >
                <div className="notif-top">
                  <h4>{n.title}</h4>
                  <span>{new Date(n.created_at).toLocaleString()}</span>
                </div>
                <p>{n.message}</p>
                {n.status !== "Read" && (
                  <span className="new-badge">New</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentNotifications;