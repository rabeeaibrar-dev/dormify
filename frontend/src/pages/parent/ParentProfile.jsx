import { useState, useEffect } from "react";
import ParentSidebar from "../../components/ParentSidebar";
import API from "../../services/api";
import { loadMyProfileImage, defaultAvatar } from "../../utils/profileImage";
import { toast } from "react-toastify";
import "../../styles/parent/ParentProfile.css";

const getCachedUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
};

const ParentProfile = () => {
  const cached = getCachedUser();
  const [editMode, setEditMode] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [imageUrl, setImageUrl] = useState(defaultAvatar);
  const [originalProfile, setOriginalProfile] = useState(null);
  const [profile, setProfile] = useState({
    name: cached.name || "",
    email: cached.email || "",
    phone: "",
    student_email: cached.student_email || "",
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
          student_email: p.student_email || cached.student_email || "",
        };
        setProfile(loaded);
        setOriginalProfile(loaded);

        localStorage.setItem(
          "user",
          JSON.stringify({
            ...cached,
            name: p.name || cached.name,
            email: p.email || cached.email,
            student_email: p.student_email || cached.student_email,
          })
        );
      }
    } catch (err) {
      const fallback = {
        name: cached.name || "",
        email: cached.email || "",
        phone: "",
        student_email: cached.student_email || "",
      };
      setProfile(fallback);
      setOriginalProfile(fallback);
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
    if (!profile.name.trim()) {
      toast.warning("Name is required");
      return;
    }

    try {
      setSaving(true);
      const res = await API.put("/profile/me", {
        name: profile.name.trim(),
        phone: profile.phone,
        student_email: profile.student_email,
      });

      if (res.data.success) {
        const updatedUser = {
          ...cached,
          name: profile.name.trim(),
          student_email: profile.student_email,
        };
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
    if (originalProfile) setProfile({ ...originalProfile });
    setEditMode(false);
  };

  const handleChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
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
    <div className="parent-layout">
      <ParentSidebar />

      <div className="parent-main">
        <div className="profile-top-bar">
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
          <div className="profile-card">
            <div className="left">
              <div className="parent-image-box">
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

              <h2>{profile.name || "Parent"}</h2>
              <p className="role-label">Parent</p>
            </div>

            <div className="right">
              <h3>Parent Info</h3>

              <div className="parent-field">
                <label>Name</label>
                <input
                  type="text"
                  name="name"
                  className={editMode ? "editable-input" : "readonly-input"}
                  value={profile.name}
                  onChange={handleChange}
                  readOnly={!editMode}
                  placeholder="Your name"
                />
              </div>

              <div className="parent-field">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  className="readonly-input"
                  value={profile.email}
                  readOnly
                />
                <small className="field-hint">Email cannot be changed</small>
              </div>

              <div className="parent-field">
                <label>Phone</label>
                <input
                  type="text"
                  name="phone"
                  className={editMode ? "editable-input" : "readonly-input"}
                  value={profile.phone}
                  onChange={handleChange}
                  readOnly={!editMode}
                  placeholder="03xx-xxxxxxx"
                />
              </div>

              <div className="parent-field">
                <label>Child Email</label>
                <input
                  type="email"
                  name="student_email"
                  className={editMode ? "editable-input" : "readonly-input"}
                  value={profile.student_email}
                  onChange={handleChange}
                  readOnly={!editMode}
                  placeholder="Student's registered email"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ParentProfile;
