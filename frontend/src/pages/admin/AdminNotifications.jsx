import AdminSidebar from "../../components/AdminSidebar";
import { useState, useEffect } from "react";
import socket from "../../socket";
import "../../styles/admin/AdminNotifications.css";

const getAuthHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const AdminNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // 📥 FETCH ADMIN NOTIFICATIONS
  const fetchNotifications = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/notifications/admin", {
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

    socket.on("adminNotification", () => {
      fetchNotifications();
    });

    return () => {
      socket.off("adminNotification");
      socket.disconnect();
    };
  }, []);

  // 🗑️ DELETE NOTIFICATION
  const deleteNotification = async (id) => {
    try {
      await fetch(`http://localhost:5000/api/notifications/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      console.error("Delete error:", err);
    }
  };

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
    <div>
      <AdminSidebar />

      <div className="notifications-main">
        <h1>Notifications</h1>
        <p className="subtitle">Monitor student activity alerts</p>

        {/* MARK ALL READ BUTTON */}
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
          <div className="notifications-list">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`notification-card ${n.status === "Read" ? "read" : "unread"}`}
              >
                <div className="card-header">
                  <strong>{n.title}</strong>
                  <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <span className={n.status === "Sent" ? "status sent" : "status read"}>
                      {n.status}
                    </span>
                    {n.type === "system" && (
                      <span className="system-badge">System</span>
                    )}
                  </div>
                </div>

                <p>{n.message}</p>
                <small>{new Date(n.created_at).toLocaleString()}</small>

                <button
                  className="delete-btn"
                  onClick={() => deleteNotification(n.id)}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminNotifications;