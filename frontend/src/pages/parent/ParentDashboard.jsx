import React, { useState, useEffect } from "react";
import { FaBell, FaMoneyBill, FaUser, FaCheckCircle } from "react-icons/fa";
import ParentSidebar from "../../components/ParentSidebar";
import "../../styles/parent/ParentDashboard.css";

const getAuthHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const formatTime = (value) => {
  if (!value) return "—";
  return new Date(value).toLocaleTimeString("en-PK", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const ParentDashboard = () => {
  const user = JSON.parse(localStorage.getItem("user"));

  const [studentData, setStudentData] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [latestFee, setLatestFee] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      if (!user?.student_email) return;

      try {
        const [studentRes, attendanceRes, feesRes, notifRes] = await Promise.all([
          fetch(
            `http://localhost:5000/api/auth/get-student?email=${user.student_email}`,
            getAuthHeader()
          ),
          fetch("http://localhost:5000/api/parent/child-attendance", getAuthHeader()),
          fetch("http://localhost:5000/api/fees/parent/child", getAuthHeader()),
          fetch("http://localhost:5000/api/notifications/unread-count", getAuthHeader()),
        ]);

        const studentJson = await studentRes.json();
        if (studentRes.ok) setStudentData(studentJson.student);

        const attendanceJson = await attendanceRes.json();
        if (attendanceRes.ok && attendanceJson.success) setAttendance(attendanceJson);

        const feesJson = await feesRes.json();
        if (feesRes.ok && Array.isArray(feesJson) && feesJson.length > 0) {
          setLatestFee(feesJson[0]);
        }

        const notifJson = await notifRes.json();
        if (notifRes.ok) setUnreadCount(notifJson.count);
      } catch (err) {
        console.log("Error fetching parent dashboard data:", err);
      }
    };

    fetchData();
  }, []);

  const latestLog = attendance?.logs?.[0];
  const todayStatus = attendance?.is_inside_hostel ? "Inside Hostel" : "Outside Hostel";

  return (
    <div className="parent-layout">
      <ParentSidebar />

      <div className="parent-main">
        <div className="parent-header">
          <h2>Parent Dashboard</h2>
          <p>Welcome, <b>{user?.name || "Parent"}</b> 👋</p>
          {studentData ? (
            <p className="guardian-tag">
              Guardian / Parent of <b>{studentData.name}</b>
            </p>
          ) : (
            <p className="guardian-tag">No student linked yet</p>
          )}
        </div>

        <div className="parent-cards">
          <div className="card">
            <FaUser />
            <div>
              <h4>Student Info</h4>
              <p>{studentData ? studentData.name : "Not linked"}</p>
            </div>
          </div>

          <div className="card">
            <FaCheckCircle />
            <div>
              <h4>Attendance</h4>
              <p>{attendance ? todayStatus : "—"}</p>
            </div>
          </div>

          <div className="card">
            <FaMoneyBill />
            <div>
              <h4>Fees</h4>
              <p>{latestFee ? latestFee.status : "No record"}</p>
            </div>
          </div>

          <div className="card">
            <FaBell />
            <div>
              <h4>Notifications</h4>
              <p>{unreadCount} unread</p>
            </div>
          </div>
        </div>

        <div className="parent-info">
          <div className="info-box">
            <h3>Latest Attendance</h3>
            {latestLog ? (
              <>
                <p>Check-out: {formatTime(latestLog.check_out_time)}</p>
                <p>Check-in: {formatTime(latestLog.check_in_time)}</p>
                <p>Status: {latestLog.check_in_time ? "Returned" : "Outside"}</p>
              </>
            ) : (
              <p>No attendance records yet</p>
            )}
          </div>

          <div className="info-box">
            <h3>Student Summary</h3>
            <p>Name: {studentData ? studentData.name : "—"}</p>
            <p>Email: {studentData ? studentData.email : "—"}</p>
            {latestFee && (
              <p>Latest Fee: Rs. {Number(latestFee.amount).toLocaleString()} ({latestFee.status})</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParentDashboard;
