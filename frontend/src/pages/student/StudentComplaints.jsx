import React, { useState, useEffect } from "react";
import axios from "axios";
import StudentSidebar from "../../components/StudentSidebar";
import socket from "../../socket";
import "../../styles/student/StudentComplaints.css";

const getAuthHeader = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});

const StudentComplaints = () => {
  const [form, setForm] = useState({
    title: "",
    category: "Room Issue",
    message: "",
  });

  const [complaints, setComplaints] = useState([]);
  const [serverMsg, setServerMsg] = useState("");

  const user = JSON.parse(localStorage.getItem("user"));
  const student_id = user?.id;

  // 🔔 SOCKET LISTENER
  useEffect(() => {
    socket.connect();

    socket.on("notification", (data) => {
      setServerMsg(data.message);
      fetchComplaints();
    });

    return () => {
      socket.off("notification");
      socket.disconnect();
    };
  }, []);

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
      setServerMsg("Failed to load complaints");
    }
  };

  useEffect(() => {
    if (student_id) {
      fetchComplaints();
    }
  }, [student_id]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // 📤 SUBMIT COMPLAINT
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.title || !form.message) {
      setServerMsg("Please fill all fields");
      return;
    }

    try {
      const res = await axios.post(
        "http://localhost:5000/api/complaints/add",
        {
          title: form.title,
          type: form.category,
          description: form.message,
          // ✅ room_no hata diya — backend DB se automatically fetch karega
        },
        getAuthHeader()
      );

      setServerMsg(res.data.message);
      setForm({ title: "", category: "Room Issue", message: "" });
      fetchComplaints();

    } catch (err) {
      console.log(err);
      setServerMsg(err.response?.data?.message || "Failed to submit complaint");
    }
  };

  return (
    <div className="student-layout">
      <StudentSidebar />

      <div className="complaints-page">

        {serverMsg && (
          <div className="server-message">{serverMsg}</div>
        )}

        <div className="complaint-form-card">
          <h2>Submit Complaint</h2>

          <form onSubmit={handleSubmit}>
            <input
              type="text"
              name="title"
              placeholder="Complaint Title"
              value={form.title}
              onChange={handleChange}
            />

            <select
              name="category"
              value={form.category}
              onChange={handleChange}
            >
              <option>Room Issue</option>
              <option>Electricity</option>
              <option>WiFi</option>
              <option>Cleanliness</option>
              <option>Security</option>
              <option>Other</option>
            </select>

            <textarea
              name="message"
              placeholder="Describe your issue..."
              value={form.message}
              onChange={handleChange}
            />

            <button type="submit">Submit Complaint</button>
          </form>
        </div>

        <div className="complaint-list-card">
          <h2>Your Complaints</h2>

          {complaints.length === 0 ? (
            <p className="empty">No complaints submitted yet</p>
          ) : (
            complaints.map((c) => (
              <div key={c.id} className="complaint-item">
                <div className="top">
                  <h4>{c.type}</h4>
                  <span className={`status ${c.status?.toLowerCase()}`}>
                    {c.status}
                  </span>
                </div>
                <p>{c.description}</p>
                <small>Room: {c.room_no}</small>
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
};

export default StudentComplaints;