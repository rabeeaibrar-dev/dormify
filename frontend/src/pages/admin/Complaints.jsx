import { useState, useEffect } from "react";
import axios from "axios";
import AdminSidebar from "../../components/AdminSidebar";
import socket from "../../socket";
import "../../styles/admin/Complaints.css";

const getAuthHeader = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});

const Complaints = () => {
  const [complaints, setComplaints] = useState([]);

  // 📥 FETCH COMPLAINTS
  const fetchComplaints = async () => {
    try {
      const res = await axios.get(
        "http://localhost:5000/api/complaints/all",
        getAuthHeader()
      );
      setComplaints(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  // 🔌 SOCKET LISTENER
  useEffect(() => {
    socket.connect();
    fetchComplaints();

    socket.on("notification", () => {
      fetchComplaints();
    });

    return () => {
      socket.off("notification");
      socket.disconnect();
    };
  }, []);

  // 🔄 UPDATE STATUS
  const updateStatus = async (id, status) => {
    try {
      await axios.put(
        `http://localhost:5000/api/complaints/update/${id}`,
        { status, assigned_to: "Maintenance Staff 1" },
        getAuthHeader()
      );
      fetchComplaints();
    } catch (err) {
      console.log(err);
    }
  };

  // 👨‍🔧 ASSIGN STAFF
  const assignStaff = async (id, staffName) => {
    try {
      await axios.put(
        `http://localhost:5000/api/complaints/update/${id}`,
        { status: "In Progress", assigned_to: staffName },
        getAuthHeader()
      );
      fetchComplaints();
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <div className="admin-page">
      <AdminSidebar />

      <div className="complaints-main">
        <h1>Complaints & Maintenance</h1>
        <p className="subtitle">Manage student complaints</p>

        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Room</th>
                <th>Type</th>
                <th>Description</th>
                <th>Status</th>
                <th>Assigned</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {complaints.map((c) => (
                <tr key={c.id}>
                  <td>{c.student_id}</td>
                  <td>{c.room_no}</td>
                  <td>{c.type}</td>
                  <td>{c.description}</td>

                  <td>
                    <span className={`status-badge ${c.status?.toLowerCase().replace(" ", "-")}`}>
                      {c.status}
                    </span>
                  </td>

                  <td>{c.assigned_to || "-"}</td>

                  <td className="actions">
                    <button className="btn-assign" onClick={() => assignStaff(c.id, "Staff 1")}>
                      Assign
                    </button>
                    <button className="btn-inprogress" onClick={() => updateStatus(c.id, "In Progress")}>
                      In Progress
                    </button>
                    <button className="btn-resolve" onClick={() => updateStatus(c.id, "Resolved")}>
                      Resolve
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Complaints;