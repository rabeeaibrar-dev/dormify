import { useEffect, useState } from "react";
import StudentSidebar from "../../components/StudentSidebar";
import { FaBed, FaUsers, FaMoneyBill, FaBell, FaExclamationCircle } from "react-icons/fa";
import "../../styles/student/StudentDashboard.css";
import { useNavigate } from "react-router-dom";

export default function StudentDashboard() {
  const [userName, setUserName] = useState("");
  const [initials, setInitials] = useState("S");
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const formatTime = (value) => {
    if (!value) return "Not yet";
    return new Date(value).toLocaleTimeString("en-PK", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatMonth = (dueDate) => {
    if (!dueDate) return "—";
    return new Date(dueDate).toLocaleDateString("en-PK", { month: "long", year: "numeric" });
  };

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (user && user.name) {
      setUserName(user.name);
      const parts = user.name.trim().split(" ");
      setInitials(parts.map(p => p[0]).join("").toUpperCase().slice(0, 2));
    }

    const fetchOverview = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("http://localhost:5000/api/student/overview", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (data.success) {
          setOverview(data.data);
        }
      } catch (err) {
        console.error("Student overview error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchOverview();
  }, []);

  return (
    <div className="dashboard">
      <StudentSidebar />

      <div className="main">

        {/* Welcome */}
        <div className="welcome">
          <div className="welcome-left">
            <h1>Welcome back, <span className="welcome-name">{userName}</span> 👋</h1>
            <p>Here's an overview of your hostel activity</p>
          </div>
          <div className="welcome-avatar">{initials}</div>
        </div>

        {loading ? (
          <p style={{ padding: "20px" }}>Loading...</p>
        ) : (
          <>
            {/* Stats */}
            <div className="stats">

              {/* Room Card */}
              <div className="card">
                <div className="card-accent" style={{ background: "#4a90e2" }}></div>
                <div className="card-icon-wrap" style={{ background: "#e8f2fd" }}>
                  <FaBed style={{ color: "#4a90e2" }} />
                </div>
                <div>
                  <h3>Room</h3>
                  {overview?.room ? (
                    <>
                      <p>Room No. {overview.room.room_no}</p>
                      <small>{overview.room.type} — Floor {overview.room.floor}</small>
                    </>
                  ) : (
                    <>
                      <p>Not Assigned</p>
                      <small>Contact admin</small>
                    </>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-accent" style={{ background: "#27ae60" }}></div>
                <div className="card-icon-wrap" style={{ background: "#e8f7ef" }}>
                  <FaUsers style={{ color: "#27ae60" }} />
                </div>
                <div>
                  <h3>Attendance</h3>
                  <p>{overview?.attendance?.month_percent ?? 0}% Active</p>
                  <small>This month</small>
                </div>
              </div>

              {/* Fee Card */}
              <div className="card">
                <div className="card-accent" style={{ background: "#f39c12" }}></div>
                <div className="card-icon-wrap" style={{ background: "#fef5e7" }}>
                  <FaMoneyBill style={{ color: "#f39c12" }} />
                </div>
                <div>
                  <h3>Fee Status</h3>
                  {overview?.fee ? (
                    <>
                      <p>{overview.fee.status}</p>
                      <small>Due: {new Date(overview.fee.due_date).toLocaleDateString()}</small>
                    </>
                  ) : (
                    <>
                      <p>No Record</p>
                      <small>Not generated yet</small>
                    </>
                  )}
                </div>
              </div>

              {/* Notifications Card */}
              <div className="card">
                <div className="card-accent" style={{ background: "#9b4d72" }}></div>
                <div className="card-icon-wrap" style={{ background: "#fbeaf0" }}>
                  <FaBell style={{ color: "#9b4d72" }} />
                </div>
                <div>
                  <h3>Notifications</h3>
                  <p>{overview?.notifications || 0} New</p>
                  
                </div>
              </div>

            </div>

            {/* Quick Actions */}
            <h2 className="section-title">Quick Actions</h2>
            <div className="actions">
              <div className="action" onClick={() => navigate("/student/room")}>
                <FaBed className="action-icon" /><span>View Room</span>
              </div>
              <div className="action" onClick={() => navigate("/student/attendance")}>
                <FaUsers className="action-icon" /><span>Attendance</span>
              </div>
              <div className="action" onClick={() => navigate("/student/fees")}>
                <FaMoneyBill className="action-icon" /><span>Fee Details</span>
              </div>
              <div className="action" onClick={() => navigate("/student/complaints")}>
                <FaExclamationCircle className="action-icon" /><span>Complaints</span>
              </div>
              <div className="action" onClick={() => navigate("/student/notifications")}>
                <FaBell className="action-icon" /><span>Notifications</span>
              </div>
            </div>

            {/* Bottom Grid */}
            <div className="bottom-grid">
              <div className="info-box">
                <h3>Today's Attendance</h3>
                <div className="info-row">
                  <span>Check-out</span>
                  <span>{formatTime(overview?.attendance?.today_check_out)}</span>
                </div>
                <div className="info-row">
                  <span>Check-in</span>
                  <span>{formatTime(overview?.attendance?.today_check_in)}</span>
                </div>
                <div className="info-row">
                  <span>Status</span>
                  <span className={`badge ${
                    overview?.attendance?.today_status === "Inside Hostel" ||
                    overview?.attendance?.today_status === "Returned"
                      ? "badge-green"
                      : "badge-pink"
                  }`}>
                    {overview?.attendance?.today_status || "—"}
                  </span>
                </div>
              </div>
              <div className="info-box">
                <h3>Fee Summary</h3>
                <div className="info-row">
                  <span>Month</span>
                  <span>{formatMonth(overview?.fee?.due_date)}</span>
                </div>
                <div className="info-row">
                  <span>Amount</span>
                  <span>Rs. {overview?.fee?.amount ? Number(overview.fee.amount).toLocaleString() : "—"}</span>
                </div>
                <div className="info-row">
                  <span>Status</span>
                  <span className={`badge ${overview?.fee?.status === "Paid" ? "badge-green" : "badge-pink"}`}>
                    {overview?.fee?.status || "N/A"}
                  </span>
                </div>
              </div>
            </div>
          </>
        )}

      </div>
    </div>
  );
}