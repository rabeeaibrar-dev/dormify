import "../../styles/parent/ParentNotifications.css";
import { useState, useEffect } from "react";
import ParentSidebar from "../../components/ParentSidebar";
import socket from "../../socket";

const getAuthHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const ParentNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/notifications/parent", getAuthHeader());
      const data = await res.json();
      if (res.ok) setNotifications(data);
    } catch (err) {
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    socket.connect();
    fetchNotifications();

    socket.on("parentNotification", () => {
      fetchNotifications();
    });

    return () => {
      socket.off("parentNotification");
      socket.disconnect();
    };
  }, []);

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
    <div className="notifications-page">
      <ParentSidebar />

      <div className="parent-main">
        <h1 className="title">Notifications</h1>
        <p className="subtitle">Recent alerts for your child</p>

        {notifications.length > 0 && (
          <button className="mark-read-btn" onClick={markAllRead} style={{ marginBottom: "16px" }}>
            Mark All as Read
          </button>
        )}

        {loading ? (
          <p>Loading...</p>
        ) : notifications.length === 0 ? (
          <p>No notifications yet</p>
        ) : (
          <div className="notifications-list">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`notification-card ${n.status === "Read" ? "read" : "unread"}`}
              >
                <div className="card-header">
                  <strong>{n.title}</strong>
                </div>
                <p>{n.message}</p>
                <small>{new Date(n.created_at).toLocaleString()}</small>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ParentNotifications;
