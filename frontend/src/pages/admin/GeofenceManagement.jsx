import { useState, useEffect } from "react";
import API from "../../services/api";
import AdminSidebar from "../../components/AdminSidebar";
import { toast } from "react-toastify";
import "../../styles/admin/GeofenceManagement.css";

const emptyForm = {
  hostel_name: "",
  latitude: "",
  longitude: "",
  allowed_radius_meters: "100",
};

const GeofenceManagement = () => {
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
      toast.error("Failed to load hostel locations");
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
      toast.warning("Fill all required fields");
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
        toast.success("Hostel updated");
      } else {
        await API.post("/admin/hostel-locations", payload);
        toast.success("Hostel added");
      }

      setForm(emptyForm);
      setEditId(null);
      fetchHostels();
    } catch (err) {
      toast.error(err.response?.data?.message || "Save failed");
    }
  };

  const handleEdit = (hostel) => {
    setEditId(hostel.id);
    setForm({
      hostel_name: hostel.hostel_name,
      latitude: hostel.latitude,
      longitude: hostel.longitude,
      allowed_radius_meters: String(hostel.allowed_radius_meters),
    });
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error("GPS not supported");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm({
          ...form,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        });
        toast.info("Location filled from GPS");
      },
      () => toast.error("Could not get location")
    );
  };

  return (
    <div className="admin-page geo-page">
      <AdminSidebar />

      <div className="geo-main">
        <h2>Hostel Geofence</h2>
        <p>Set hostel GPS location and allowed check-in radius</p>

        <div className="geo-form-card">
          <h3>{editId ? "Edit Hostel" : "Add Hostel Location"}</h3>

          <input
            name="hostel_name"
            placeholder="Hostel Name"
            value={form.hostel_name}
            onChange={handleChange}
          />
          <input
            name="latitude"
            placeholder="Latitude"
            value={form.latitude}
            onChange={handleChange}
          />
          <input
            name="longitude"
            placeholder="Longitude"
            value={form.longitude}
            onChange={handleChange}
          />
          <input
            name="allowed_radius_meters"
            placeholder="Allowed radius (meters)"
            value={form.allowed_radius_meters}
            onChange={handleChange}
          />

          <div className="geo-btn-row">
            <button type="button" className="geo-btn secondary" onClick={useMyLocation}>
              Use My GPS
            </button>
            <button type="button" className="geo-btn" onClick={handleSubmit}>
              {editId ? "Update" : "Save"}
            </button>
            {editId && (
              <button
                type="button"
                className="geo-btn secondary"
                onClick={() => {
                  setEditId(null);
                  setForm(emptyForm);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        <div className="geo-list-card">
          <h3>Saved Hostels</h3>
          {loading ? (
            <p>Loading...</p>
          ) : hostels.length === 0 ? (
            <p>No hostel location set yet</p>
          ) : (
            hostels.map((h) => (
              <div key={h.id} className="geo-item">
                <div>
                  <strong>{h.hostel_name}</strong>
                  <p>
                    {Number(h.latitude).toFixed(5)}, {Number(h.longitude).toFixed(5)} —{" "}
                    {h.allowed_radius_meters}m radius
                  </p>
                </div>
                <button className="geo-btn small" onClick={() => handleEdit(h)}>
                  Edit
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default GeofenceManagement;
