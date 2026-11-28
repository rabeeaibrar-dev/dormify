import { useState, useEffect } from "react";
import API from "../../services/api";
import AdminSidebar from "../../components/AdminSidebar";
import { toast } from "react-toastify";
import { FaMapMarkerAlt, FaCog } from "react-icons/fa";
import "../../styles/admin/AdminSettings.css";

const emptyForm = {
  hostel_name: "",
  latitude: "",
  longitude: "",
  allowed_radius_meters: "100",
};

const AdminSettings = () => {
  const [hostels, setHostels] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchHostels = async () => {
    try {
      setLoading(true);
      const res = await API.get("/admin/hostel-locations");
      if (res.data.success) {
        setHostels(res.data.hostels);
      }
    } catch (err) {
      if (err.response?.status === 403) {
        toast.error("Admin access required. Please log out and sign in as admin.");
      } else {
        toast.error("Failed to load hostel locations");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHostels();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async () => {
    if (!form.hostel_name || !form.latitude || !form.longitude) {
      toast.warning("Fill hostel name, latitude, and longitude");
      return;
    }

    try {
      const payload = {
        hostel_name: form.hostel_name,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        allowed_radius_meters: Number(form.allowed_radius_meters) || 100,
      };

      if (editId) {
        await API.put(`/admin/hostel-locations/${editId}`, payload);
        toast.success("Location updated");
      } else {
        await API.post("/admin/hostel-locations", payload);
        toast.success("Location saved");
      }

      setForm(emptyForm);
      setEditId(null);
      fetchHostels();
    } catch (err) {
      if (err.response?.status === 403) {
        toast.error("Admin access required. Please log out and sign in as admin.");
      } else {
        toast.error(err.response?.data?.message || "Save failed");
      }
    }
  };

  const handleEdit = (hostel) => {
    setEditId(hostel.id);
    setForm({
      hostel_name: hostel.hostel_name,
      latitude: String(hostel.latitude),
      longitude: String(hostel.longitude),
      allowed_radius_meters: String(hostel.allowed_radius_meters),
    });
  };

  const handleCancelEdit = () => {
    setEditId(null);
    setForm(emptyForm);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error("GPS not supported on this device");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm({
          ...form,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        });
        toast.info("Coordinates filled from your current location");
      },
      () => toast.error("Could not get your location — allow GPS access")
    );
  };

  return (
    <div className="admin-page settings-page">
      <AdminSidebar />

      <div className="settings-main">
        <div className="settings-header">
          <FaCog className="settings-header-icon" />
          <div>
            <h2>Settings</h2>
            <p>Configure hostel location coordinates for student attendance check-in</p>
          </div>
        </div>

        <section className="settings-section">
          <div className="section-title-row">
            <FaMapMarkerAlt />
            <h3>Hostel Location Coordinates</h3>
          </div>
          <p className="section-desc">
            Set the GPS latitude, longitude, and allowed radius. Students can only check in when
            they are within this area.
          </p>

          <div className="settings-form-card">
            <h4>{editId ? "Edit Location" : "Add Hostel Location"}</h4>

            <div className="form-grid">
              <div className="form-field full">
                <label>Hostel Name</label>
                <input
                  name="hostel_name"
                  placeholder="e.g. Queen Mary Girls Hostel"
                  value={form.hostel_name}
                  onChange={handleChange}
                />
              </div>

              <div className="form-field">
                <label>Latitude</label>
                <input
                  name="latitude"
                  placeholder="e.g. 31.563364"
                  value={form.latitude}
                  onChange={handleChange}
                />
              </div>

              <div className="form-field">
                <label>Longitude</label>
                <input
                  name="longitude"
                  placeholder="e.g. 74.341391"
                  value={form.longitude}
                  onChange={handleChange}
                />
              </div>

              <div className="form-field full">
                <label>Allowed Radius (meters)</label>
                <input
                  name="allowed_radius_meters"
                  placeholder="100"
                  value={form.allowed_radius_meters}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="settings-btn-row">
              <button type="button" className="settings-btn secondary" onClick={useMyLocation}>
                Use My GPS
              </button>
              <button type="button" className="settings-btn" onClick={handleSubmit}>
                {editId ? "Update Location" : "Save Location"}
              </button>
              {editId && (
                <button type="button" className="settings-btn secondary" onClick={handleCancelEdit}>
                  Cancel
                </button>
              )}
            </div>
          </div>

          <div className="settings-list-card">
            <h4>Saved Locations</h4>
            {loading ? (
              <p className="empty-msg">Loading...</p>
            ) : hostels.length === 0 ? (
              <p className="empty-msg">No location set yet. Add coordinates above.</p>
            ) : (
              hostels.map((h) => (
                <div key={h.id} className="location-item">
                  <div>
                    <strong>{h.hostel_name}</strong>
                    <p>
                      Lat: {Number(h.latitude).toFixed(5)}, Lng: {Number(h.longitude).toFixed(5)}
                    </p>
                    <p>Radius: {h.allowed_radius_meters} meters</p>
                  </div>
                  <button type="button" className="settings-btn small" onClick={() => handleEdit(h)}>
                    Edit
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default AdminSettings;
