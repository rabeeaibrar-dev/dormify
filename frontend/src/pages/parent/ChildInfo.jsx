import React, { useState, useEffect } from "react";
import ParentSidebar from "../../components/ParentSidebar";
import { FaUser, FaHome, FaPhone, FaMapMarkerAlt, FaIdCard } from "react-icons/fa";
import "../../styles/parent/ChildInfo.css";

const ChildInfo = () => {

  const user = JSON.parse(localStorage.getItem("user"));
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChild = async () => {
      if (!user?.student_email) return;

      try {
        const res = await fetch(
          `http://localhost:5000/api/auth/get-student?email=${user.student_email}`,
          {
            headers: { Authorization: localStorage.getItem("token") }
          }
        );
        const data = await res.json();
        if (res.ok) setStudent(data.student);
      } catch (err) {
        console.log(err);
      } finally {
        setLoading(false);
      }
    };

    fetchChild();
  }, []);

  if (loading) return <div className="child-layout"><ParentSidebar /><div className="child-main"><p>Loading...</p></div></div>;

  return (
    <div className="child-layout">
      <ParentSidebar />
      <div className="child-main">

        <h2 className="title">Child Information</h2>
        <p className="subtitle">Student details</p>

        <div className="child-card">
          <div className="row"><FaUser /> <span>Name: {student?.name || "—"}</span></div>
          <div className="row"><FaIdCard /> <span>Roll No: {student?.roll_no || "—"}</span></div>
          <div className="row"><FaHome /> <span>Assigned Room: {student?.room_no || "—"}</span></div>
          <div className="row"><FaPhone /> <span>Phone: {student?.phone || "—"}</span></div>
        </div>

      </div>
    </div>
  );
};

export default ChildInfo;