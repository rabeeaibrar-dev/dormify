import { useState, useEffect, useCallback } from "react";
import API from "../../services/api";
import AdminSidebar from "../../components/AdminSidebar";
import { FaCheck, FaTimes, FaSearch } from "react-icons/fa";
import { toast } from "react-toastify";
import "../../styles/admin/StudentRegistrations.css";

const StudentRegistrations = () => {
  const [registrations, setRegistrations] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);

  const fetchRegistrations = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get("/students/registrations");
      setRegistrations(res.data);
    } catch (err) {
      toast.error("Failed to load registrations");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRegistrations();
  }, [fetchRegistrations]);

  const handleStatusUpdate = async (userId, status) => {
    const actionLabel = status === "approved" ? "approve" : "reject";
    if (!window.confirm(`Are you sure you want to ${actionLabel} this registration?`)) return;

    try {
      setActionId(userId);
      await API.put(`/students/registrations/${userId}/status`, { status });
      toast.success(`Registration ${status}`);
      fetchRegistrations();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${actionLabel} registration`);
    } finally {
      setActionId(null);
    }
  };

  const filtered = registrations.filter((item) => {
    if (filter !== "all" && item.approval_status !== filter) return false;
    const q = search.toLowerCase();
    return (
      item.name?.toLowerCase().includes(q) ||
      item.email?.toLowerCase().includes(q) ||
      (item.roll_no || "").toLowerCase().includes(q)
    );
  });

  const pendingCount = registrations.filter((r) => r.approval_status === "pending").length;

  return (
    <div className="registrations-page">
      <AdminSidebar />

      <div className="registrations-main">
        <h1>Student Registrations</h1>
        <p>Review and approve student sign-up requests</p>

        <div className="registrations-toolbar">
          <div className="filter-tabs">
            {["all", "pending", "approved", "rejected"].map((tab) => (
              <button
                key={tab}
                className={`filter-tab ${filter === tab ? "active" : ""}`}
                onClick={() => setFilter(tab)}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab === "pending" && pendingCount > 0 && (
                  <span className="pending-badge">{pendingCount}</span>
                )}
              </button>
            ))}
          </div>

          <div className="search-box">
            <FaSearch />
            <input
              type="text"
              placeholder="Search by name, email or roll no..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="registrations-card">
          {loading ? (
            <p>Loading registrations...</p>
          ) : filtered.length === 0 ? (
            <p className="empty-msg">No registrations found</p>
          ) : (
            <div className="table-scroll-wrapper">
              <table className="registrations-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Roll No</th>
                    <th>Registered</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.user_id}>
                      <td className="cell-name" title={item.name}>{item.name}</td>
                      <td className="cell-email" title={item.email}>{item.email}</td>
                      <td>{item.phone || "—"}</td>
                      <td className="cell-roll" title={item.roll_no || undefined}>
                        {item.roll_no || "—"}
                      </td>
                      <td>{new Date(item.created_at).toLocaleDateString()}</td>
                      <td>
                        <span className={`status-pill ${item.approval_status}`}>
                          {item.approval_status}
                        </span>
                      </td>
                      <td className="cell-actions">
                        {item.approval_status === "pending" ? (
                          <div className="action-btns">
                            <button
                              className="approve-btn"
                              disabled={actionId === item.user_id}
                              onClick={() => handleStatusUpdate(item.user_id, "approved")}
                              title="Approve"
                            >
                              <FaCheck /> Approve
                            </button>
                            <button
                              className="reject-btn"
                              disabled={actionId === item.user_id}
                              onClick={() => handleStatusUpdate(item.user_id, "rejected")}
                              title="Reject"
                            >
                              <FaTimes /> Reject
                            </button>
                          </div>
                        ) : (
                          <span className="no-action">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentRegistrations;
