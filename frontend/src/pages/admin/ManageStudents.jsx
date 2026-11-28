import { useState, useEffect, useCallback } from "react";
import API from "../../services/api";
import socket from "../../socket";
import AdminSidebar from "../../components/AdminSidebar";
import { FaEdit, FaTrash, FaSearch, FaTimes } from "react-icons/fa";
import { toast } from "react-toastify";
import "../../styles/admin/ManageStudents.css";

const emptyForm = { name: "", roll_no: "", phone: "", email: "" };

const ManageStudents = () => {
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get("/students");
      setStudents(res.data);
    } catch (err) {
      toast.error("Failed to load students");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents();

    socket.connect();
    socket.on("studentProfileUpdated", (data) => {
      toast.info("Student profile updated. Refreshing list...");
      fetchStudents();
    });

    return () => {
      socket.off("studentProfileUpdated");
      socket.disconnect();
    };
  }, [fetchStudents]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Add student — name, roll_no and email are required
  const addStudent = async () => {
    if (!form.name || !form.roll_no || !form.email) {
      toast.warning("Name, Roll No and Email are required");
      return;
    }
    try {
      setSubmitting(true);
      await API.post("/students", form);
      toast.success("Student added! Default password is Roll No.");
      setForm(emptyForm);
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add student");
    } finally {
      setSubmitting(false);
    }
  };

  // Delete student — also removes login credentials
  const deleteStudent = async (id) => {
    if (!window.confirm("Are you sure you want to delete this student?")) return;
    try {
      await API.delete(`/students/${id}`);
      toast.success("Student deleted");
      fetchStudents();
    } catch (err) {
      toast.error("Failed to delete student");
    }
  };

  const openEdit = (student) => {
    setEditId(student.id);
    setEditForm({
      name: student.name,
      roll_no: student.roll_no,
      phone: student.phone || "",
      email: student.email || "",
    });
    setEditModal(true);
  };

  const handleEditChange = (e) => setEditForm({ ...editForm, [e.target.name]: e.target.value });

  // Update student — name, roll_no and email are required
  const saveEdit = async () => {
    if (!editForm.name || !editForm.roll_no || !editForm.email) {
      toast.warning("Name, Roll No and Email are required");
      return;
    }
    try {
      setSubmitting(true);
      await API.put(`/students/${editId}`, editForm);
      toast.success("Student updated successfully!");
      setEditModal(false);
      fetchStudents();
    } catch (err) {
      toast.error("Failed to update student");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredStudents = students.filter(
    (s) =>
      s.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.roll_no?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="admin-page">
      <AdminSidebar />

      <div className="students-main">

        <div className="page-header">
          <h1>Manage Students</h1>
          <span className="count-badge">{students.length} Students</span>
        </div>

        <div className="card">
          <h3>Add New Student</h3>
          <div className="form-grid">
            <input
              name="name"
              placeholder="Student Name "
              value={form.name}
              onChange={handleChange}
            />
            <input
              name="roll_no"
              placeholder="Roll No "
              value={form.roll_no}
              onChange={handleChange}
            />
            <input
              name="phone"
              placeholder="Phone No"
              value={form.phone}
              onChange={handleChange}
            />
            <input
              name="email"
              placeholder="Email "
              value={form.email}
              onChange={handleChange}
            />
          </div>
          <button className="primary-btn" onClick={addStudent} disabled={submitting}>
            {submitting ? "Adding..." : "+ Add Student"}
          </button>
        </div>

        <div className="search-wrapper">
          <FaSearch className="search-icon" />
          <input
            className="search-input"
            placeholder="Search by name or roll no..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-card">
          {loading ? (
            <div className="loading-state">Loading students...</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Roll No</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Guardian Name</th>
                  <th>Guardian Address</th>
                  <th>Parent Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length > 0 ? (
                  filteredStudents.map((s, index) => (
                    <tr key={s.id}>
                      <td>{index + 1}</td>
                      <td>{s.name}</td>
                      <td><span className="roll-badge">{s.roll_no}</span></td>
                      <td>{s.phone || "—"}</td>
                      <td>{s.email || "—"}</td>
                      <td>{s.guardian_name || "—"}</td>
                      <td className="guardian-address-cell">{s.guardian_address || "—"}</td>
                      <td>{s.parent_linked ? "Parent Linked" : "Parent Not Linked"}</td>
                      <td className="action-btns">
                        <button className="edit-btn" onClick={() => openEdit(s)}>
                          <FaEdit /> Edit
                        </button>
                        <button className="student-delete-btn" onClick={() => deleteStudent(s.id)}>
                          <FaTrash /> Delete
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" className="empty">No students found</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {editModal && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="modal-header">
              <h3>Edit Student</h3>
              <button className="modal-close" onClick={() => setEditModal(false)}>
                <FaTimes />
              </button>
            </div>
            <div className="form-grid">
              <input
                name="name"
                placeholder="Student Name *"
                value={editForm.name}
                onChange={handleEditChange}
              />
              <input
                name="roll_no"
                placeholder="Roll No *"
                value={editForm.roll_no}
                onChange={handleEditChange}
              />
              <input
                name="phone"
                placeholder="Phone No"
                value={editForm.phone}
                onChange={handleEditChange}
              />
              <input
                name="email"
                placeholder="Email *"
                value={editForm.email}
                onChange={handleEditChange}
              />
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="primary-btn" onClick={saveEdit} disabled={submitting}>
                {submitting ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ManageStudents;