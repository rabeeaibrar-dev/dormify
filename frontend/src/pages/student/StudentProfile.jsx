import React, { useState, useEffect } from "react";
import StudentSidebar from "../../components/StudentSidebar";
import API from "../../services/api";
import { loadMyProfileImage, defaultAvatar } from "../../utils/profileImage";
import { toast } from "react-toastify";
import "../../styles/student/StudentProfile.css";

const getCachedUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
};

const StudentProfile = () => {
  const cached = getCachedUser();
  const [editMode, setEditMode] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [imageUrl, setImageUrl] = useState(defaultAvatar);
  const [originalStudent, setOriginalStudent] = useState(null);
  const [student, setStudent] = useState({
    name: cached.name || "",
    email: cached.email || "",
    phone: "",
    roll_no: "",
    guardian_name: "",
    guardian_address: "",
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);

    try {
      const res = await API.get("/profile/me");

      if (res.data.success) {
        const p = res.data.profile;
        const loaded = {
          name: p.name || cached.name || "",
          email: p.email || cached.email || "",
          phone: p.phone || "",
          roll_no: p.roll_no || "",
          guardian_name: p.guardian_name || "",
          guardian_address: p.guardian_address || "",
        };
        setStudent(loaded);
        setOriginalStudent(loaded);

        localStorage.setItem(
          "user",
          JSON.stringify({
            ...cached,
            name: p.name || cached.name,
            email: p.email || cached.email,
          })
        );
      }
    } catch (err) {
      const fallback = {
        name: cached.name || "",
        email: cached.email || "",
        phone: "",
        roll_no: "",
        guardian_name: "",
        guardian_address: "",
      };
      setStudent(fallback);
      setOriginalStudent(fallback);
    }

    try {
      const img = await loadMyProfileImage();
      setImageUrl(img);
    } catch (err) {
      setImageUrl(defaultAvatar);
    }

    setLoading(false);
  };

  const handleSave = async () => {
    if (!student.name.trim()) {
      toast.warning("Name is required");
      return;
    }

    try {
      setSaving(true);
      const res = await API.put("/profile/me", {
        name: student.name.trim(),
        phone: student.phone,
        guardian_name: student.guardian_name.trim(),
        guardian_address: student.guardian_address.trim(),
      });

      if (res.data.success) {
        const updatedUser = { ...cached, name: student.name.trim() };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        toast.success("Profile saved successfully");
        setEditMode(false);
        loadProfile();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (originalStudent) setStudent({ ...originalStudent });
    setEditMode(false);
  };

  const handleChange = (e) => {
    setStudent({ ...student, [e.target.name]: e.target.value });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("profile_picture", file);

    try {
      setUploading(true);
      await API.post("/profile/upload-picture", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const img = await loadMyProfileImage();
      setImageUrl(img);
      toast.success("Profile picture saved");
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="layout">
      <StudentSidebar />

      <div className="main-content">
        <div className="profile-top">
          <h2>My Profile</h2>
          <div className="profile-actions">
            {!editMode ? (
              <button type="button" onClick={() => setEditMode(true)} disabled={loading}>
                Edit Profile
              </button>
            ) : (
              <>
                <button type="button" onClick={handleSave} disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>
                <button type="button" className="btn-cancel" onClick={handleCancel} disabled={saving}>
                  Cancel
                </button>
              </>
            )}
          </div>
        </div>

        {loading ? (
          <p>Loading profile...</p>
        ) : (
          <>
            <div className="profile-card">
              <div className="left">
                <div className="image-box">
                  <img src={imageUrl} alt="profile" />
                  <label className="upload-label">
                    {uploading ? "Uploading..." : "Change Photo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      disabled={uploading}
                    />
                  </label>
                </div>

                <h3>{student.name || "Student"}</h3>
                <p className="role">Student</p>
              </div>

              <div className="right">
                <div className="field">
                  <label>Name</label>
                  <input
                    type="text"
                    name="name"
                    className={editMode ? "editable-input" : "readonly-input"}
                    value={student.name}
                    onChange={handleChange}
                    readOnly={!editMode}
                    placeholder="Your name"
                  />
                </div>

                <div className="field">
                  <label>Email</label>
                  <input type="email" name="email" value={student.email} readOnly className="readonly-input" />
                  <small className="field-hint">Email cannot be changed</small>
                </div>

                <div className="field">
                  <label>Phone</label>
                  <input
                    type="text"
                    name="phone"
                    className={editMode ? "editable-input" : "readonly-input"}
                    value={student.phone}
                    onChange={handleChange}
                    readOnly={!editMode}
                    placeholder="03xx-xxxxxxx"
                  />
                </div>

                <div className="field">
                  <label>Roll No</label>
                  <input type="text" name="roll_no" value={student.roll_no} readOnly className="readonly-input" />
                  <small className="field-hint">Set by admin</small>
                </div>
              </div>
            </div>

            <div className="profile-card guardian-section">
              <div className="section-header">
                <h3>Guardian Information</h3>
              </div>
              <div className="guardian-grid">
                <div className="field">
                  <label>Guardian/Parent Name</label>
                  <input
                    type="text"
                    name="guardian_name"
                    className={editMode ? "editable-input" : "readonly-input"}
                    value={student.guardian_name}
                    onChange={handleChange}
                    readOnly={!editMode}
                    placeholder="e.g., Father's name or Parent's name"
                  />
                </div>

                <div className="field">
                  <label>Guardian Address</label>
                  <textarea
                    name="guardian_address"
                    className={editMode ? "editable-input" : "readonly-input"}
                    value={student.guardian_address}
                    onChange={handleChange}
                    readOnly={!editMode}
                    placeholder="Home address or permanent address"
                    rows="3"
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default StudentProfile;