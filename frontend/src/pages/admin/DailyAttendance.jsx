import { useState, useEffect } from "react";
import API from "../../services/api";
import AdminSidebar from "../../components/AdminSidebar";
import { toast } from "react-toastify";
import "../../styles/admin/DailyAttendance.css";

const DailyAttendance = () => {
  const [records, setRecords] = useState([]);
  const [students, setStudents] = useState([]);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [studentId, setStudentId] = useState("");
  const [summary, setSummary] = useState({ total: 0, present: 0, late: 0, pending: 0, absent: 0 });
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = { date };
      if (studentId) params.student_id = studentId;

      const [attendanceRes, studentsRes] = await Promise.all([
        API.get("/admin/daily-attendance", { params }),
        API.get("/students"),
      ]);

      if (attendanceRes.data.success) {
        setRecords(attendanceRes.data.records);
        setSummary({
          total: attendanceRes.data.total_students,
          present: attendanceRes.data.present_count || 0,
          late: attendanceRes.data.late_count || 0,
          pending: attendanceRes.data.pending_count || 0,
          absent: attendanceRes.data.absent_count || 0,
        });
      }

      setStudents(studentsRes.data || []);
    } catch (err) {
      toast.error("Failed to load daily attendance");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatTime = (value) => {
    if (!value) return "—";
    const d = new Date(value);
    const hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, "0");
    if (hours === 0) {
      return `00:${minutes} am`;
    }
    return d.toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit", hour12: true });
  };

  const formatDate = (value) => {
    if (!value) return "—";
    const d = new Date(value);
    return d.toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" });
  };

  const getRecordStatus = (record, displayDate) => {
    // If admin already updated it, show current status with time and date
    if (record.admin_updated_at) {
      return {
        status: record.status,
        markedAt: record.admin_updated_at,
        updatedAt: record.admin_updated_at,
        markedByAdmin: true,
      };
    }

    if (record.status === "pending") {
      // Pending records remain pending until admin review
      return {
        status: "pending",
        markedAt: null,
        markedByAdmin: false,
      };
    }

    return {
      status: record.status,
      markedAt: record.marked_at,
      markedByAdmin: false,
    };
  };

  const handleUpdateStatus = async (attendanceId, currentStatus, newStatus) => {
    try {
      setUpdatingId(attendanceId);
      const response = await API.put(
        `/admin/daily-attendance/${attendanceId}/update-status`,
        { new_status: newStatus }
      );

      if (response.data.success) {
        toast.success("Attendance updated successfully");
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update attendance");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="admin-page daily-attendance-page">
      <AdminSidebar />

      <div className="daily-att-main">
        <h2>Daily Attendance</h2>
        <p className="subtitle">Students who marked attendance inside hostel premises</p>

        <div className="summary-cards">
          <div className="summary-card">
            <span>Total Students</span>
            <strong>{summary.total}</strong>
          </div>
          <div className="summary-card present">
            <span>Present</span>
            <strong>{summary.present}</strong>
          </div>
          <div className="summary-card late">
            <span>Late</span>
            <strong>{summary.late}</strong>
          </div>
          <div className="summary-card pending">
            <span>Pending</span>
            <strong>{summary.pending}</strong>
          </div>
          <div className="summary-card absent">
            <span>Absent</span>
            <strong>{summary.absent}</strong>
          </div>
        </div>

        <div className="filter-row">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">All Students</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.roll_no || "—"})
              </option>
            ))}
          </select>
          <button type="button" className="filter-btn" onClick={fetchData}>
            Apply Filter
          </button>
        </div>

        <div className="daily-table-card">
          {loading ? (
            <p>Loading...</p>
          ) : records.length === 0 ? (
            <p className="muted">No students found</p>
          ) : (
            <div className="table-scroll">
              <table className="daily-att-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Roll No</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Marked At</th>
                    <th>Hostel</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((row) => {
                    const recordInfo = getRecordStatus(row, date);
                    const isPendingWithin2Days = row.attendance_id && row.status === "pending" && 
                      Math.floor((new Date() - new Date(date)) / (1000 * 60 * 60 * 24)) < 2;
                    
                    return (
                      <tr key={row.student_id}>
                        <td>{row.student_name}</td>
                        <td>{row.roll_no || "—"}</td>
                        <td className="email-cell" title={row.email}>{row.email}</td>
                        <td>
                          <div className="status-cell">
                            <span className={`status-pill ${recordInfo.status}`}>
                              {row.display_status || recordInfo.status}
                            </span>
                            {isPendingWithin2Days && (
                              <div className="status-actions">
                                <button
                                  type="button"
                                  className="status-btn present"
                                  onClick={() => handleUpdateStatus(row.attendance_id, row.status, "present")}
                                  disabled={updatingId === row.attendance_id}
                                  title="Mark as Present"
                                >
                                  ✓ Present
                                </button>
                                <button
                                  type="button"
                                  className="status-btn absent"
                                  onClick={() => handleUpdateStatus(row.attendance_id, row.status, "absent")}
                                  disabled={updatingId === row.attendance_id}
                                  title="Mark as Absent"
                                >
                                  ✗ Absent
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                        <td>
                          {recordInfo.markedAt ? (
                            <>
                              {recordInfo.markedByAdmin ? (
                                <>
                                  <div>Updated On: {formatDate(recordInfo.markedAt)}</div>
                                  <div>Updated At: {formatTime(recordInfo.markedAt)}</div>
                                  <div style={{ marginTop: "4px", fontSize: "0.85em", color: "#666" }}>(Updated by Admin)</div>
                                </>
                              ) : (
                                <>
                                  <div>{formatDate(recordInfo.markedAt)}</div>
                                  <div>{formatTime(recordInfo.markedAt)}</div>
                                </>
                              )}
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td>{row.hostel_name || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DailyAttendance;
