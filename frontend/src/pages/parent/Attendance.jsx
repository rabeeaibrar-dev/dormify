import React, { useEffect, useState } from "react";
import ParentSidebar from "../../components/ParentSidebar";
import "../../styles/parent/Attendance.css";

const getAuthHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const formatTime = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, "0");
  if (hours === 0) {
    return `00:${minutes} am`;
  }
  return d.toLocaleTimeString("en-PK", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatDate = (value) => {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getRecordStatus = (record) => {
  // If admin updated it, show the admin-updated status with time and date
  if (record.admin_updated_at) {
    return {
      status: record.status,
      display: record.status === "late" ? "Late" : record.status.charAt(0).toUpperCase() + record.status.slice(1),
      markedAt: record.admin_updated_at,
      updatedAt: record.admin_updated_at,
      markedByAdmin: true,
    };
  }

  if (record.status === "pending") {
    // Pending attendance should remain pending until admin review
    return {
      status: "pending",
      display: "Pending",
      markedAt: null,
      markedByAdmin: false,
    };
  }

  return {
    status: record.status,
    display: record.status === "late" ? "Late" : record.status.charAt(0).toUpperCase() + record.status.slice(1),
    markedAt: record.marked_at,
    markedByAdmin: false,
  };
};

const getLogStatus = (log) => {
  if (log.display_status) return log.display_status;
  if (!log.check_out_time) return "Absent";
  if (!log.check_in_time) return "Outside";
  return "Present";
};

const Attendance = () => {
  const [tripAttendance, setTripAttendance] = useState(null);
  const [dailyAttendance, setDailyAttendance] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        const [tripRes, dailyRes] = await Promise.all([
          fetch("http://localhost:5000/api/parent/child-attendance", getAuthHeader()),
          fetch("http://localhost:5000/api/parent/child-daily-attendance", getAuthHeader()),
        ]);

        const tripData = await tripRes.json();
        const dailyData = await dailyRes.json();

        if (tripRes.ok && tripData.success) setTripAttendance(tripData);
        if (dailyRes.ok && dailyData.success) setDailyAttendance(dailyData);
      } catch (err) {
        console.error("Attendance fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, []);

  const tripLogs = tripAttendance?.logs || [];
  const dailyRecords = dailyAttendance?.records || [];

  const todayTripLog = tripLogs.find(
    (log) => log.check_out_time && new Date(log.check_out_time).toDateString() === new Date().toDateString()
  );

  const todayTripStatus = tripAttendance
    ? tripAttendance.is_inside_hostel
      ? todayTripLog
        ? todayTripLog.check_in_time
          ? todayTripLog.display_status || "Present"
          : "Outside"
        : "Inside Hostel"
      : "Outside"
    : "—";

  return (
    <div className="att-layout">
      <ParentSidebar />

      <div className="att-main">
        <h2 className="title">Attendance</h2>
        <p className="subtitle">Monitor your child's daily and check-in activity</p>

        {loading ? (
          <p>Loading...</p>
        ) : (
          <>
            <div className="today-card">
              <h3>Daily Attendance — Today</h3>
              {dailyAttendance?.marked_today ? (() => {
                const recordInfo = getRecordStatus(dailyAttendance?.today_record);
                const statusClass = recordInfo.status === "late" ? "late" : recordInfo.status === "pending" ? "pending" : recordInfo.status === "absent" ? "absent" : "present";
                return (
                  <>
                    <p>
                      Status: <span className={statusClass}>{recordInfo.display}</span>
                    </p>
                    <div>
                      {recordInfo.markedByAdmin ? (
                        <>
                          <p style={{ margin: 0 }}>Updated By: Admin</p>
                          <p style={{ margin: 0 }}>Updated On: {formatDate(recordInfo.updatedAt)}</p>
                          <p style={{ margin: 0 }}>Updated At: {formatTime(recordInfo.updatedAt)}</p>
                        </>
                      ) : (
                        <p style={{ margin: 0 }}>Marked at: {recordInfo.markedAt ? formatTime(recordInfo.markedAt) : "—"}</p>
                      )}
                    </div>
                  </>
                );
              })() : (
                <p>Status: <span className="absent">Not Marked</span></p>
              )}
              
              <div style={{ backgroundColor: "#f0f4f8", border: "1px solid #cbd5e0", borderRadius: "6px", padding: "12px", marginTop: "12px" }}>
                <p style={{ margin: "0 0 8px 0", fontWeight: "600", color: "#2d3748", fontSize: "0.95em" }}>📋 Daily Attendance Rules:</p>
                <ul style={{ margin: "0", paddingLeft: "20px", fontSize: "0.9em", color: "#4a5568", lineHeight: "1.6" }}>
                  <li><strong>Marking Window:</strong> 08:00 AM to 11:59 PM (Pakistan Time)</li>
                  <li><strong>Location Requirement:</strong> Must be inside hostel premises</li>
                  <li><strong>Late Marking:</strong> After 6:00 PM counts as "Late"</li>
                  <li><strong>Status Updates:</strong> Admin can update pending records</li>
                </ul>
              </div>
            </div>

            <div className="att-table">
              <div className="att-header daily-header">
                <span>Date</span>
                <span>Status</span>
                <span>Marked At</span>
                <span>Hostel</span>
              </div>

              {dailyRecords.length === 0 ? (
                <p style={{ padding: "16px" }}>No daily attendance records yet</p>
              ) : (
                dailyRecords.map((item) => {
                  const recordInfo = getRecordStatus(item);
                  const statusClass = recordInfo.status === "late" ? "late" : recordInfo.status === "pending" ? "pending" : recordInfo.status === "absent" ? "absent" : "present";
                  
                  return (
                    <div className="att-row" key={item.id}>
                      <span>{formatDate(item.attendance_date)}</span>
                      <span className={`status ${statusClass}`}>{recordInfo.display}</span>
                      <span>
                        {recordInfo.markedAt ? (
                          recordInfo.markedByAdmin ? (
                            <>
                              <div>{formatDate(recordInfo.markedAt)}</div>
                              <div>{formatTime(recordInfo.markedAt)}</div>
                              <div style={{ marginTop: "4px", fontSize: "0.85em", color: "#666" }}>(Admin)</div>
                            </>
                          ) : (
                            formatTime(recordInfo.markedAt)
                          )
                        ) : (
                          "—"
                        )}
                      </span>
                      <span>{item.hostel_name || "—"}</span>
                    </div>
                  );
                })
              )}
            </div>

            <h3 className="section-heading">Check-in / Check-out Activity</h3>

            <div className="today-card">
              <h3>Today Status</h3>
              <p>
                Status: <span className={todayTripStatus.toLowerCase().replace(/ /g, "-")}>{todayTripStatus}</span>
              </p>
              <p>Check-out: {formatTime(todayTripLog?.check_out_time)}</p>
              <p>Check-in: {formatTime(todayTripLog?.check_in_time)}</p>
            </div>

            <div className="att-table">
              <div className="att-header">
                <span>Date</span>
                <span>Check-Out</span>
                <span>Check-In</span>
                <span>Status</span>
              </div>

              {tripLogs.length === 0 ? (
                <p style={{ padding: "16px" }}>No check-in/out records yet</p>
              ) : (
                tripLogs.map((item) => {
                  const status = getLogStatus(item);
                  return (
                    <div className="att-row" key={item.id}>
                      <span>{formatDate(item.check_out_time)}</span>
                      <span>{formatTime(item.check_out_time)}</span>
                      <span>{formatTime(item.check_in_time)}</span>
                      <span className={`status ${status.toLowerCase().replace(/ /g, "-")}`}>{status}</span>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Attendance;
