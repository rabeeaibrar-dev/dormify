import React, { useState, useEffect } from "react";
import axios from "axios";
import StudentSidebar from "../../components/StudentSidebar";
import "../../styles/student/RoomInfo.css";

const RoomInfo = () => {
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchRoomInfo = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/rooms/my-room", {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        });
        setRoom(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load room info");
      } finally {
        setLoading(false);
      }
    };

    fetchRoomInfo();
  }, []);

  return (
    <div style={{ display: "flex" }}>
      <StudentSidebar />

      <div className="myroom-page" style={{ flex: 1 }}>
        <h2 className="title animate-title">My Room</h2>

        {loading && <p>Loading...</p>}
        {error && <p style={{ color: "red" }}>{error}</p>}

        {room && (
          <div className="myroom-card animate-card">

            <div className="room-row">
              <span>Student Name</span>
              <b>{room.studentName}</b>
            </div>

            <div className="room-row">
              <span>Room No</span>
              <b>{room.roomNo}</b>
            </div>

            <div className="room-row">
              <span>Type</span>
              <b>{room.type}</b>
            </div>

            <div className="room-row">
              <span>Capacity</span>
              <b>{room.capacity}</b>
            </div>

            <div className="room-row">
              <span>Floor</span>
              <b>{room.floor || "Not specified"}</b>
            </div>

            <div className="room-row">
              <span>Allocated Date</span>
              <b>{new Date(room.allocatedAt).toLocaleDateString()}</b>
            </div>

          </div>
        )}
      </div>
    </div>
  );
};

export default RoomInfo;