import { useState, useEffect } from "react";
import API from "../../services/api";
import AdminSidebar from "../../components/AdminSidebar";
import { toast } from "react-toastify";
import "../../styles/admin/AttendanceLogs.css";

const AttendanceLogs = () => {
  const [logs, setLogs] = useState([]);
  const [insideStudents, setInsideStudents] = useState([]);
  const [students, setStudents] = useState([]);
  const [date, setDate] = useState("");
  const [studentId, setStudentId] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      setLoading(true);

      const params = {};
      if (date) params.date = date;
      if (studentId) params.student_id = studentId;

      const [logsRes, insideRes, studentsRes] = await Promise.all([
        API.get("/admin/attendance-logs", { params }),
        API.get("/admin/students-inside"),
        API.get("/students"),
      ]);

      if (logsRes.data.success) setLogs(logsRes.data.logs);
      if (insideRes.data.success) setInsideStudents(insideRes.data.students);
      setStudents(studentsRes.data || []);
    } catch (err) {
      toast.error("Failed to load attendance data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleFilter = () => {
    fetchData();
  };

  const formatTime = (value) => {
    if (!value) return "—";
    return new Date(value).toLocaleString();
  };

  return (
    <div className="admin-page attendance-logs-page">
      <AdminSidebar />

      <div className="att-logs-main">
        <h2>Attendance Logs</h2>

        <div className="inside-card">
          <h3>Students Currently Inside ({insideStudents.length})</h3>
          {insideStudents.length === 0 ? (
            <p className="muted">No students inside hostel right now</p>
          ) : (
            <div className="inside-list">
              {insideStudents.map((s) => (
                <div key={s.id} className="inside-item">
                  <strong>{s.student_name}</strong>
                  <span>Roll: {s.roll_no || "—"}</span>
                  <span>Last return: {formatTime(s.last_return_time)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="filter-row">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">All Students</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.roll_no || s.email})
              </option>
            ))}
          </select>
          <button onClick={handleFilter}>Filter</button>
        </div>

        <div className="logs-table-wrap">
          {loading ? (
            <p>Loading...</p>
          ) : logs.length === 0 ? (
            <p className="muted">No logs found</p>
          ) : (
            <table className="logs-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll No</th>
                  <th>Hostel</th>
                  <th>Left Hostel</th>
                  <th>Returned</th>
                  <th>Status</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>{log.student_name}</td>
                    <td>{log.roll_no || "—"}</td>
                    <td>{log.hostel_name}</td>
                    <td>{formatTime(log.check_out_time)}</td>
                    <td>{formatTime(log.check_in_time)}</td>
                    <td>{log.display_status || log.status}</td>
                    <td>{log.ip_address || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default AttendanceLogs;
