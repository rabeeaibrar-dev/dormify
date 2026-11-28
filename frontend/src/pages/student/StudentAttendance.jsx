import React, { useState, useEffect } from "react";
import StudentSidebar from "../../components/StudentSidebar";
import API from "../../services/api";
import { toast } from "react-toastify";
import { getDistanceInMeters, formatPremisesDistance } from "../../utils/haversine";
import "../../styles/student/StudentAttendance.css";

const StudentAttendance = () => {
  const [isInsideHostel, setIsInsideHostel] = useState(true);
  const [nextAction, setNextAction] = useState("checkout");
  const [logs, setLogs] = useState([]);
  const [hostel, setHostel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [gpsStatus, setGpsStatus] = useState("");
  const [liveDistance, setLiveDistance] = useState(null);
  const [distanceLoading, setDistanceLoading] = useState(false);
  const [dailyMarkedToday, setDailyMarkedToday] = useState(false);
  const [dailyTodayRecord, setDailyTodayRecord] = useState(null);
  const [dailyRecords, setDailyRecords] = useState([]);
  const [dailyLoading, setDailyLoading] = useState(false);
  const [canCheckout, setCanCheckout] = useState(false);
  const [canMarkDaily, setCanMarkDaily] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [attendanceRes, hostelRes, dailyRes] = await Promise.all([
        API.get("/my-attendance"),
        API.get("/hostel-location"),
        API.get("/daily-attendance/my"),
      ]);

      if (attendanceRes.data.success) {
        const inside =
          typeof attendanceRes.data.is_inside_hostel === "boolean"
            ? attendanceRes.data.is_inside_hostel
            : true;

        setIsInsideHostel(inside);
        setNextAction(attendanceRes.data.next_action || (inside ? "checkout" : "checkin"));
        setLogs(attendanceRes.data.logs || []);
      }

      if (hostelRes.data.success) {
        setHostel(hostelRes.data.hostel);
      }

      if (dailyRes.data.success) {
        setDailyMarkedToday(dailyRes.data.marked_today);
        setDailyTodayRecord(dailyRes.data.today_record);
        setDailyRecords(dailyRes.data.records || []);
      }
    } catch (err) {
      toast.error("Failed to load attendance data");
    } finally {
      setLoading(false);
    }
  };

  const formatApiError = (data, fallback) => {
    if (!data?.message) return fallback;

    if (data.distance != null && data.allowed_radius_meters != null) {
      return data.message.includes("m from hostel")
        ? data.message
        : formatPremisesDistance(data.distance, data.allowed_radius_meters);
    }

    if (data.distance != null) {
      return `${data.message} (${Math.round(data.distance)}m from hostel)`;
    }

    return data.message;
  };

  const getGpsPosition = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("GPS not supported on this device"));
        return;
      }

      setGpsStatus("Getting your location...");

      navigator.geolocation.getCurrentPosition(
        (position) => {
          setGpsStatus("");
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        () => {
          setGpsStatus("");
          reject(new Error("Please allow location access to check in/out"));
        },
        { enableHighAccuracy: true, timeout: 15000 }
      );
    });
  };

  const refreshLiveDistance = async () => {
    if (!hostel) return;

    try {
      setDistanceLoading(true);
      const coords = await getGpsPosition();
      const distance = getDistanceInMeters(
        coords.latitude,
        coords.longitude,
        Number(hostel.latitude),
        Number(hostel.longitude)
      );
      setLiveDistance(distance);
    } catch (err) {
      setLiveDistance(null);
      toast.error(err.message || "Could not get your location");
    } finally {
      setDistanceLoading(false);
    }
  };

  useEffect(() => {
    if (hostel && !loading) {
      refreshLiveDistance();
    }
  }, [hostel, loading]);

  const getKarachiMinutes = () => {
    const timeString = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Karachi",
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());

    const [hour, minute] = timeString.split(":").map(Number);
    return hour * 60 + minute;
  };

  const updateTimeWindow = () => {
    const currentMinutes = getKarachiMinutes();
    setCanCheckout(currentMinutes >= 7 * 60 && currentMinutes < 20 * 60);
    // Allow marking daily attendance from 8:00 AM (480) to 11:59 PM (1439)
    const markingStart = 8 * 60;      // 480 minutes (8:00 AM)
    const markingEnd = 23 * 60 + 59;  // 1439 minutes (11:59 PM)
    setCanMarkDaily(currentMinutes >= markingStart && currentMinutes <= markingEnd);
  };

  useEffect(() => {
    updateTimeWindow();
    const interval = setInterval(updateTimeWindow, 30000); // Check every 30 seconds for accurate timing
    return () => clearInterval(interval);
  }, []);

  const runAttendanceAction = async (endpoint, fallbackError) => {
    try {
      setActionLoading(true);
      const coords = await getGpsPosition();

      if (hostel) {
        const distance = getDistanceInMeters(
          coords.latitude,
          coords.longitude,
          Number(hostel.latitude),
          Number(hostel.longitude)
        );
        setLiveDistance(distance);

        const allowed = Number(hostel.allowed_radius_meters) || 100;
        if (distance > allowed) {
          toast.error(formatPremisesDistance(distance, allowed));
          return;
        }
      }

      const res = await API.post(endpoint, {
        latitude: coords.latitude,
        longitude: coords.longitude,
        hostel_id: hostel?.id,
        device_info: navigator.userAgent,
      });

      if (res.data.success) {
        const distanceMsg = res.data.distance ? ` (${Math.round(res.data.distance)}m from hostel)` : "";
        toast.success(`${res.data.message}${distanceMsg}`);
        loadData();
      }
    } catch (err) {
      const data = err.response?.data;
      toast.error(formatApiError(data, err.message || fallbackError));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = () =>
    runAttendanceAction("/checkout", "Check-out failed. Make sure you are inside hostel premises.");

  const handleCheckIn = () =>
    runAttendanceAction("/checkin", "Check-in failed. Make sure you are inside hostel premises.");

  const handleMarkDailyAttendance = async () => {
    try {
      setDailyLoading(true);
      const coords = await getGpsPosition();

      if (hostel) {
        const distance = getDistanceInMeters(
          coords.latitude,
          coords.longitude,
          Number(hostel.latitude),
          Number(hostel.longitude)
        );
        setLiveDistance(distance);

        const allowed = Number(hostel.allowed_radius_meters) || 100;
        if (distance > allowed) {
          toast.error(formatPremisesDistance(distance, allowed));
          return;
        }
      }

      const res = await API.post("/daily-attendance/mark", {
        latitude: coords.latitude,
        longitude: coords.longitude,
        hostel_id: hostel?.id,
        device_info: navigator.userAgent,
      });

      if (res.data.success) {
        toast.success(res.data.message);
        loadData();
      }
    } catch (err) {
      const data = err.response?.data;
      toast.error(formatApiError(data, err.message || "Failed to mark daily attendance"));
    } finally {
      setDailyLoading(false);
    }
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return "—";
    const hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, "0");
    if (hours === 0) {
      return `00:${minutes} am`;
    }
    return d.toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit", hour12: true });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" });
  };

  const getRecordStatus = (record) => {
    // If admin updated it, show the admin-updated status with time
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
      // Pending records remain pending until admin review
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

  return (
    <div className="attendance-layout">
      <StudentSidebar />

      <div className="attendance-main">
        <div className="attendance-header">
          <h2>Attendance</h2>
          <p>Mark daily attendance and manage check-in / check-out</p>
        </div>

        <div className="attendance-card daily-attendance-card">
          <h3>Daily Attendance</h3>
          <p className="section-desc">Mark your presence once per day while inside hostel premises.</p>

          {loading ? (
            <p className="status-text">Loading...</p>
          ) : (
            <>
              {dailyMarkedToday && dailyTodayRecord ? (() => {
                const recordInfo = getRecordStatus(dailyTodayRecord);
                return (
                  <>
                    <p className={`status-text ${recordInfo.status === "late" ? "daily-late" : recordInfo.status === "pending" ? "daily-pending" : recordInfo.status === "absent" ? "daily-absent" : "daily-marked"}`}>
                      {recordInfo.status === "late" ? "⏱ Late Attendance Marked" : recordInfo.status === "pending" ? "⏳ Pending Review" : recordInfo.status === "absent" ? "✗ Marked Absent" : "✓ Today's attendance marked"}
                    </p>
                    <p className="geo-detail">
                      {recordInfo.status === "pending" ? (
                        "Status set at: —"
                      ) : recordInfo.markedByAdmin ? (
                        <span>
                          Updated On: {formatDate(recordInfo.updatedAt)}<br />
                          Updated At: {formatTime(recordInfo.updatedAt)}
                        </span>
                      ) : (
                        `Marked at: ${formatTime(recordInfo.markedAt)}`
                      )}
                    </p>
                  </>
                );
              })() : (
                <p className="status-text">Today's attendance not marked yet</p>
              )}
              
              <button
                type="button"
                className="attendance-btn daily-mark-btn active"
                onClick={handleMarkDailyAttendance}
                disabled={dailyLoading || actionLoading || !canMarkDaily || dailyMarkedToday}
              >
                {dailyLoading ? "Marking..." : canMarkDaily ? "Mark Daily Attendance" : "Not Available Now"}
              </button>
              
              <div style={{ backgroundColor: "#f0f4f8", border: "1px solid #cbd5e0", borderRadius: "6px", padding: "12px", marginTop: "12px" }}>
                <p style={{ margin: "0 0 8px 0", fontWeight: "600", color: "#2d3748", fontSize: "0.95em" }}>📋 Attendance Marking Rules:</p>
                <ul style={{ margin: "0", paddingLeft: "20px", fontSize: "0.9em", color: "#4a5568", lineHeight: "1.6" }}>
                  <li><strong>Marking Window:</strong> 08:00 AM to 11:59 PM (Pakistan Time)</li>
                  <li><strong>Location Requirement:</strong> Must be inside hostel premises</li>
                  <li><strong>Frequency:</strong> One mark per day</li>
                  <li><strong>Late Marking:</strong> After 6:00 PM counts as "Late"</li>
                  <li><strong>Reminder:</strong> 6:00 PM alert if not yet marked</li>
                </ul>
              </div>
            </>
          )}

          {dailyRecords.length > 0 && (
            <div className="daily-history">
              <h4>Recent Daily Records</h4>
              {dailyRecords.slice(0, 7).map((record) => {
                const recordInfo = getRecordStatus(record);
                const statusClass = recordInfo.status === "late" ? "daily-late" : recordInfo.status === "pending" ? "daily-pending" : recordInfo.status === "absent" ? "daily-absent" : "daily-present";
                
                return (
                  <div key={record.id} className="daily-history-item">
                    <span>{new Date(record.attendance_date).toLocaleDateString()}</span>
                    <span className={statusClass}>{recordInfo.display}</span>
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
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="attendance-section-divider">
          <span>Check-in / Check-out</span>
        </div>

        {hostel && (
          <div className="attendance-card hostel-info-card">
            <h3>Hostel Geofence</h3>
            <p><strong>{hostel.hostel_name}</strong></p>
            <p className="geo-detail">
              Allowed radius: {hostel.allowed_radius_meters} meters
            </p>
            <p className="geo-detail">
              Location: {Number(hostel.latitude).toFixed(5)}, {Number(hostel.longitude).toFixed(5)}
            </p>
          </div>
        )}

        <div className="attendance-card">
          <h3>Today Status</h3>
          {loading ? (
            <p className="status-text">Loading...</p>
          ) : (
            <p className="status-text">
              {isInsideHostel ? "Inside Hostel" : "Outside Hostel"}
            </p>
          )}

          {gpsStatus && <p className="gps-status">{gpsStatus}</p>}

          {hostel && (
            <div className="distance-info">
              {distanceLoading ? (
                <p className="distance-text">Checking your distance from hostel...</p>
              ) : liveDistance != null ? (
                <p className={`distance-text ${liveDistance > (hostel.allowed_radius_meters || 100) ? "outside" : "inside"}`}>
                  {formatPremisesDistance(liveDistance, hostel.allowed_radius_meters)}
                </p>
              ) : (
                <p className="distance-text">Location not available</p>
              )}
              <button
                type="button"
                className="refresh-distance-btn"
                onClick={refreshLiveDistance}
                disabled={distanceLoading || actionLoading}
              >
                Refresh Location
              </button>
            </div>
          )}

          <div className="cycle-steps">
            <div className={`cycle-step ${nextAction === "checkout" ? "current" : "done"}`}>
              <span className="step-num">1</span>
              <span>Check Out when leaving</span>
            </div>
            <div className={`cycle-step ${nextAction === "checkin" ? "current" : "pending"}`}>
              <span className="step-num">2</span>
              <span>Check In when you return</span>
            </div>
          </div>

          <p className="flow-hint">
            {nextAction === "checkout"
              ? "You are inside the hostel. Check out first before going outside."
              : "You are outside. Check in only after you return to the hostel."}
          </p>

          <div className="btn-group">
            <button
              className={`attendance-btn ${nextAction === "checkout" ? "active" : ""}`}
              onClick={handleCheckOut}
              disabled={actionLoading || nextAction !== "checkout" || !canCheckout}
            >
              {actionLoading && nextAction === "checkout" ? "Checking Out..." : "Check Out (Leave)"}
            </button>

            <button
              className={`attendance-btn ${nextAction === "checkin" ? "active" : ""}`}
              onClick={handleCheckIn}
              disabled={actionLoading || nextAction !== "checkin"}
            >
              {actionLoading && nextAction === "checkin" ? "Checking In..." : "Check In (Return)"}
            </button>
          </div>
          {!canCheckout && nextAction === "checkout" && (
            <p className="status-text warning-text">
              Check-out is allowed only between 07:00 AM and 08:00 PM Pakistan Time. 
               <br />
              You Must Have to Check-In Before 10:00 PM Otherwise Your Parents & Admin Will Be Notified.
            </p>
          )}
        </div>

        <div className="attendance-notifications">
          <h3>My Attendance History</h3>

          {logs.length === 0 ? (
            <p className="empty">No attendance records yet</p>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="notif-card">
                <div className="notif-header">
                  <h4>{log.hostel_name}</h4>
                  <span className={`status-badge ${log.check_in_time ? "inside" : "outside"}`}>
                    {log.check_in_time ? "Returned" : "Still Outside"}
                  </span>
                </div>
                <p>Left: {formatTime(log.check_out_time)}</p>
                <p>Returned: {formatTime(log.check_in_time)}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentAttendance;
