import AdminSidebar from "../../components/AdminSidebar";
import "../../styles/admin/Reports.css";
import { useState, useEffect } from "react";
import {
  PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer
} from "recharts";

const API_BASE = "http://localhost:5000/api/reports";

const MONTHS = [
  { value: "1", label: "January" }, { value: "2", label: "February" },
  { value: "3", label: "March" }, { value: "4", label: "April" },
  { value: "5", label: "May" }, { value: "6", label: "June" },
  { value: "7", label: "July" }, { value: "8", label: "August" },
  { value: "9", label: "September" }, { value: "10", label: "October" },
  { value: "11", label: "November" }, { value: "12", label: "December" },
];

const currentYear = new Date().getFullYear();
const YEARS = [currentYear, currentYear - 1, currentYear - 2].map(String);

const Reports = () => {
  const [activeTab, setActiveTab] = useState("fee");
  const [stats, setStats] = useState(null);

  // Fee state
  const [feeData, setFeeData] = useState({ summary: { paid: 0, unpaid: 0, total: 0 }, details: [] });
  const [feeMonth, setFeeMonth] = useState("");
  const [feeYear, setFeeYear] = useState(String(currentYear));

  // Room state
  const [roomData, setRoomData] = useState({ stats: {}, rooms: [] });
  const [roomFloor, setRoomFloor] = useState("");
  const [roomType, setRoomType] = useState("");

  // Complaints state
  const [complaintData, setComplaintData] = useState({ summary: {}, byType: [], details: [] });
  const [complaintStatus, setComplaintStatus] = useState("");

  const [loading, setLoading] = useState(false);

  // Fetch overview stats
  useEffect(() => {
    fetch(`${API_BASE}/stats`)
      .then(r => r.json())
      .then(setStats)
      .catch(console.error);
  }, []);

  // Fetch fee data
  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (feeMonth) params.append("month", feeMonth);
    if (feeYear) params.append("year", feeYear);
    fetch(`${API_BASE}/fee-summary?${params}`)
      .then(r => r.json())
      .then(setFeeData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [feeMonth, feeYear]);

  // Fetch room data
  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (roomFloor) params.append("floor", roomFloor);
    if (roomType) params.append("type", roomType);
    fetch(`${API_BASE}/room-occupancy?${params}`)
      .then(r => r.json())
      .then(setRoomData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [roomFloor, roomType]);

  // Fetch complaints data
  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (complaintStatus) params.append("status", complaintStatus);
    fetch(`${API_BASE}/complaints?${params}`)
      .then(r => r.json())
      .then(setComplaintData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [complaintStatus]);

  // CSV Export
  const exportCSV = (data, filename) => {
    if (!data.length) return;
    const headers = Object.keys(data[0]).join(",");
    const rows = data.map(row => Object.values(row).map(v => `"${v ?? ""}"`).join(",")).join("\n");
    const blob = new Blob([headers + "\n" + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const PIE_COLORS = ["#10b981", "#ef4444"];
  const COMPLAINT_COLORS = ["#f59e0b", "#bf8191", "#10b981"];

  const pieChartData = [
    { name: "Paid", value: Number(feeData.summary?.paid) || 0 },
    { name: "Unpaid", value: Number(feeData.summary?.unpaid) || 0 },
  ];

  const complaintPieData = [
    { name: "Pending", value: Number(complaintData.summary?.pending) || 0 },
    { name: "In Progress", value: Number(complaintData.summary?.in_progress) || 0 },
    { name: "Resolved", value: Number(complaintData.summary?.resolved) || 0 },
  ];

  return (
    <div>
      <AdminSidebar />
      <div className="reports-main">

        {/* Header */}
        <h1>Reports Dashboard</h1>
        <p className="subtitle">Visualize hostel data and performance</p>

        {/* Summary Stats Cards */}
        {stats && (
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-icon">👩‍🎓</span>
              <div>
                <p className="stat-label">Total Students</p>
                <h2>{stats.students?.total || 0}</h2>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon">✅</span>
              <div>
                <p className="stat-label">Fee Paid</p>
                <h2>{stats.fees?.paid || 0} / {stats.fees?.total || 0}</h2>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon">🏠</span>
              <div>
                <p className="stat-label">Rooms Occupied</p>
                <h2>{stats.rooms?.occupied || 0} / {stats.rooms?.total_rooms || 0}</h2>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon">⚠️</span>
              <div>
                <p className="stat-label">Pending Complaints</p>
                <h2>{stats.complaints?.pending || 0}</h2>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="tabs">
          <button className={`tab-btn ${activeTab === "fee" ? "active" : ""}`} onClick={() => setActiveTab("fee")}>
            💰 Fee Report
          </button>
          <button className={`tab-btn ${activeTab === "room" ? "active" : ""}`} onClick={() => setActiveTab("room")}>
            🏠 Room Occupancy
          </button>
          <button className={`tab-btn ${activeTab === "complaints" ? "active" : ""}`} onClick={() => setActiveTab("complaints")}>
            📋 Complaints
          </button>
        </div>

        {/* ── FEE REPORT ── */}
        {activeTab === "fee" && (
          <>
            <div className="section-header">
              <h2>Fee Collection Report</h2>
              <div className="filters">
                <select value={feeMonth} onChange={e => setFeeMonth(e.target.value)}>
                  <option value="">All Months</option>
                  {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
                <select value={feeYear} onChange={e => setFeeYear(e.target.value)}>
                  {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
                <button className="export-btn" onClick={() => exportCSV(feeData.details, "fee_report.csv")}>
                  ⬇ Export CSV
                </button>
              </div>
            </div>

            <div className="charts-container">
              <div className="chart-card">
                <h3>Fee Collection Status</h3>
                <PieChart width={300} height={300}>
                  <Pie data={pieChartData} cx={150} cy={150} innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                    {pieChartData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
                <div className="pie-summary">
                  <span className="paid">Paid: {feeData.summary?.paid || 0}</span>
                  <span className="unpaid">Unpaid: {feeData.summary?.unpaid || 0}</span>
                </div>
              </div>
            </div>

            <div className="table-card">
              <h3>Fee Details</h3>
              {loading ? <p className="loading-text">Loading...</p> : (
                <table className="reports-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Student Name</th>
                      <th>Roll No</th>
                      <th>Room</th>
                      <th>Amount</th>
                      <th>Due Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {feeData.details.length === 0 ? (
                      <tr><td colSpan="7" className="no-data">No records found</td></tr>
                    ) : feeData.details.map((row, i) => (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        <td>{row.student_name}</td>
                        <td>{row.roll_no}</td>
                        <td>{row.room_no || "—"}</td>
                        <td>Rs. {Number(row.amount).toLocaleString()}</td>
                        <td>{row.due_date ? new Date(row.due_date).toLocaleDateString('en-GB') : "—"}</td>
                        <td><span className={row.status === "Paid" ? "paid" : "unpaid"}>{row.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {/* ── ROOM OCCUPANCY ── */}
        {activeTab === "room" && (
          <>
            <div className="section-header">
              <h2>Room Occupancy Report</h2>
              <div className="filters">
                <select value={roomFloor} onChange={e => setRoomFloor(e.target.value)}>
                  <option value="">All Floors</option>
                  <option value="Ground">Ground</option>
                  <option value="1st">1st Floor</option>
                  <option value="2nd">2nd Floor</option>
                  <option value="3rd">3rd Floor</option>
                </select>
                <select value={roomType} onChange={e => setRoomType(e.target.value)}>
                  <option value="">All Types</option>
                  <option value="Single">Single</option>
                  <option value="Shared">Shared</option>
                </select>
                <button className="export-btn" onClick={() => exportCSV(roomData.rooms, "room_report.csv")}>
                  ⬇ Export CSV
                </button>
              </div>
            </div>

            <div className="mini-stats">
              <div className="mini-card"><p>Total Rooms</p><h3>{roomData.stats?.total_rooms || 0}</h3></div>
              <div className="mini-card"><p>Total Capacity</p><h3>{roomData.stats?.total_capacity || 0}</h3></div>
              <div className="mini-card"><p>Occupied</p><h3>{roomData.stats?.total_occupied || 0}</h3></div>
              <div className="mini-card"><p>Vacant</p><h3>{roomData.stats?.total_vacant || 0}</h3></div>
            </div>

            <div className="charts-container">
              <div className="chart-card wide">
                <h3>Room Occupancy</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={roomData.rooms}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="room_no" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="capacity" fill="#e8b4bc" name="Capacity" />
                    <Bar dataKey="occupied" fill="#bf8191" name="Occupied" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="table-card">
              <h3>Room Details</h3>
              {loading ? <p className="loading-text">Loading...</p> : (
                <table className="reports-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Room No</th>
                      <th>Type</th>
                      <th>Floor</th>
                      <th>Capacity</th>
                      <th>Occupied</th>
                      <th>Vacant</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roomData.rooms.length === 0 ? (
                      <tr><td colSpan="8" className="no-data">No records found</td></tr>
                    ) : roomData.rooms.map((row, i) => (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        <td>{row.room_no}</td>
                        <td>{row.type}</td>
                        <td>{row.floor || "—"}</td>
                        <td>{row.capacity}</td>
                        <td>{row.occupied}</td>
                        <td>{row.vacant}</td>
                        <td>
                          <span className={row.vacant === 0 ? "unpaid" : "paid"}>
                            {row.vacant === 0 ? "Full" : "Available"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {/* ── COMPLAINTS REPORT ── */}
        {activeTab === "complaints" && (
          <>
            <div className="section-header">
              <h2>Complaints Report</h2>
              <div className="filters">
                <select value={complaintStatus} onChange={e => setComplaintStatus(e.target.value)}>
                  <option value="">All Status</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
                <button className="export-btn" onClick={() => exportCSV(complaintData.details, "complaints_report.csv")}>
                  ⬇ Export CSV
                </button>
              </div>
            </div>

            <div className="charts-container">
              <div className="chart-card">
                <h3>Status Breakdown</h3>
                <PieChart width={300} height={340}>
                  <Pie data={complaintPieData} cx={150} cy={140} innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                    {complaintPieData.map((_, i) => <Cell key={i} fill={COMPLAINT_COLORS[i]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend layout="horizontal" verticalAlign="bottom" align="center" iconSize={12} wrapperStyle={{ marginTop: 12 }} />
                </PieChart>
              </div>

              <div className="chart-card wide">
                <h3>Complaints by Type</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={complaintData.byType}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="type" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#bf8191" name="Count" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="table-card">
              <h3>Complaints Details</h3>
              {loading ? <p className="loading-text">Loading...</p> : (
                <table className="reports-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Student</th>
                      <th>Roll No</th>
                      <th>Room</th>
                      <th>Title</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Assigned To</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {complaintData.details.length === 0 ? (
                      <tr><td colSpan="9" className="no-data">No records found</td></tr>
                    ) : complaintData.details.map((row, i) => (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        <td>{row.student_name || "—"}</td>
                        <td>{row.roll_no || "—"}</td>
                        <td>{row.room_no || "—"}</td>
                        <td>{row.title}</td>
                        <td>{row.type}</td>
                        <td>
                          <span className={row.status === "Resolved" ? "paid" : "unpaid"}>
                            {row.status}
                          </span>
                        </td>
                        <td>{row.assigned_to || "—"}</td>
                        <td>{new Date(row.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

      </div>
    </div>
  );
};

export default Reports;