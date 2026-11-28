import { useState, useEffect, useCallback } from "react";
import API from "../../services/api";
import AdminSidebar from "../../components/AdminSidebar";
import { FaEdit, FaTrash, FaTimes, FaUserPlus } from "react-icons/fa";
import { toast } from "react-toastify";
import "../../styles/admin/RoomManagement.css";

const emptyForm = { room_no: "", type: "Single", capacity: "", floor: "" };

const RoomManagement = () => {
  const [rooms, setRooms] = useState([]);
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);

  const [assignModal, setAssignModal] = useState(false);
  const [assignRoomId, setAssignRoomId] = useState(null);
  const [assignStudentId, setAssignStudentId] = useState("");

  const fetchRooms = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get("/rooms");
      setRooms(res.data);
    } catch (err) {
      toast.error("Failed to load rooms");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchStudents = useCallback(async () => {
    try {
      const res = await API.get("/students");
      setStudents(res.data);
    } catch (err) {
      toast.error("Failed to load students");
    }
  }, []);

  useEffect(() => {
    fetchRooms();
    fetchStudents();
  }, [fetchRooms, fetchStudents]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Add room
  const addRoom = async () => {
    if (!form.room_no || !form.capacity || !form.floor) {
      toast.warning("Room No, Capacity and Floor are required");
      return;
    }
    try {
      setSubmitting(true);
      await API.post("/rooms", form);
      toast.success("Room added successfully!");
      setForm(emptyForm);
      fetchRooms();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add room");
    } finally {
      setSubmitting(false);
    }
  };

  // Delete room
  const deleteRoom = async (id) => {
    if (!window.confirm("Are you sure you want to delete this room?")) return;
    try {
      await API.delete(`/rooms/${id}`);
      toast.success("Room deleted");
      fetchRooms();
    } catch (err) {
      toast.error("Failed to delete room");
    }
  };

  // Edit room
  const openEdit = (room) => {
    setEditId(room.id);
    setEditForm({
      room_no: room.room_no,
      type: room.type,
      capacity: room.capacity,
      floor: room.floor || "",
    });
    setEditModal(true);
  };

  const handleEditChange = (e) => setEditForm({ ...editForm, [e.target.name]: e.target.value });

  const saveEdit = async () => {
    if (!editForm.room_no || !editForm.capacity || !editForm.floor) {
      toast.warning("Room No, Capacity and Floor are required");
      return;
    }
    try {
      setSubmitting(true);
      await API.put(`/rooms/${editId}`, editForm);
      toast.success("Room updated successfully!");
      setEditModal(false);
      fetchRooms();
    } catch (err) {
      toast.error("Failed to update room");
    } finally {
      setSubmitting(false);
    }
  };

  // Assign room to student
  const openAssign = (roomId) => {
    setAssignRoomId(roomId);
    setAssignStudentId("");
    setAssignModal(true);
  };

  const saveAssign = async () => {
    if (!assignStudentId) {
      toast.warning("Please select a student");
      return;
    }
    try {
      setSubmitting(true);
      await API.post("/rooms/assign", {
        room_id: assignRoomId,
        student_id: assignStudentId,
      });
      toast.success("Room assigned successfully!");
      setAssignModal(false);
      fetchRooms();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to assign room");
    } finally {
      setSubmitting(false);
    }
  };

  const getStatus = (room) => room.occupied >= room.capacity ? "Full" : "Available";

  return (
    <div className="admin-page">
      <AdminSidebar />

      <div className="room-main">
        <h1>Room Management</h1>
        <p className="subtitle">Manage hostel rooms & availability</p>

        {/* Add Room Form */}
        <div className="form-card">
          <h3>Add New Room</h3>
          <div className="form-grid">
            <input name="room_no" placeholder="Room No *" value={form.room_no} onChange={handleChange} />
            <select name="type" value={form.type} onChange={handleChange}>
              <option value="Single">Single</option>
              <option value="Shared">Shared</option>
            </select>
            <input name="capacity" type="number" min="1" placeholder="Capacity *" value={form.capacity} onChange={handleChange} />
            <input name="floor" placeholder="Floor * (e.g. Ground, 1st, 2nd)" value={form.floor} onChange={handleChange} />
          </div>
          <button className="add-room-btn" onClick={addRoom} disabled={submitting}>
            {submitting ? "Adding..." : "+ Add Room"}
          </button>
        </div>

        {/* Rooms Table */}
        {loading ? (
          <div className="loading-state">Loading rooms...</div>
        ) : (
          <table className="room-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Room No</th>
                <th>Type</th>
                <th>Floor</th>
                <th>Capacity</th>
                <th>Occupied</th>
                <th>Assigned Students</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rooms.length > 0 ? (
                rooms.map((room, index) => (
                  <tr key={room.id}>
                    <td>{index + 1}</td>
                    <td><strong>{room.room_no}</strong></td>
                    <td>{room.type}</td>
                    <td>{room.floor || "-"}</td>
                    <td>{room.capacity}</td>
                    <td>{room.occupied}</td>
                    <td>
                      {room.assigned_students && room.assigned_students.length > 0 ? (
                        <div className="assigned-students">
                          {room.assigned_students.map((student) => (
                            <div key={student.id} className="assigned-student">
                              {student.name} ({student.roll_no})
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="no-students">No students</span>
                      )}
                    </td>
                    <td>
                      <span className={`status ${getStatus(room) === "Available" ? "available" : "full"}`}>
                        {getStatus(room)}
                      </span>
                    </td>
                    <td className="action-btns">
                      <button className="edit-btn" onClick={() => openEdit(room)}>
                        <FaEdit /> Edit
                      </button>
                      <button className="assign-btn" onClick={() => openAssign(room.id)} disabled={getStatus(room) === "Full"}>
                        <FaUserPlus /> Assign
                      </button>
                      <button className="room-delete-btn" onClick={() => deleteRoom(room.id)}>
                        <FaTrash /> Delete
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="empty">No rooms found</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Edit Modal */}
      {editModal && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="modal-header">
              <h3>Edit Room</h3>
              <button className="modal-close" onClick={() => setEditModal(false)}><FaTimes /></button>
            </div>
            <div className="form-grid">
              <input name="room_no" placeholder="Room No *" value={editForm.room_no} onChange={handleEditChange} />
              <select name="type" value={editForm.type} onChange={handleEditChange}>
                <option value="Single">Single</option>
                <option value="Shared">Shared</option>
              </select>
              <input name="capacity" type="number" min="1" placeholder="Capacity *" value={editForm.capacity} onChange={handleEditChange} />
              <input name="floor" placeholder="Floor *" value={editForm.floor} onChange={handleEditChange} />
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="add-room-btn" onClick={saveEdit} disabled={submitting}>
                {submitting ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Room Modal */}
      {assignModal && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="modal-header">
              <h3>Assign Room to Student</h3>
              <button className="modal-close" onClick={() => setAssignModal(false)}><FaTimes /></button>
            </div>
            <div className="form-grid">
              <select value={assignStudentId} onChange={(e) => setAssignStudentId(e.target.value)}>
                <option value="">-- Select Student --</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.roll_no}){s.current_room ? ` - ${s.current_room}` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setAssignModal(false)}>Cancel</button>
              <button className="add-room-btn" onClick={saveAssign} disabled={submitting}>
                {submitting ? "Assigning..." : "Assign Room"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomManagement;