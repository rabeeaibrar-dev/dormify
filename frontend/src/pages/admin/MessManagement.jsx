import React, { useState, useEffect } from 'react';
import AdminSidebar from "../../components/AdminSidebar";
import API from "../../services/api";
import "../../styles/admin/MessManagement.css";

const defaultWeeklyMenu = [
  { day: "Monday", breakfast: "Halwa Puri", lunch: "Chicken Karahi", dinner: "Maash Daal" },
  { day: "Tuesday", breakfast: "Omelette Toast", lunch: "Mutton Karahi", dinner: "Chana Chawal" },
  { day: "Wednesday", breakfast: "Pakoray", lunch: "Behari Kabab", dinner: "Aloo Gobi" },
  { day: "Thursday", breakfast: "Anday Halwa", lunch: "Chicken Pulao", dinner: "Palak Paneer" },
  { day: "Friday", breakfast: "Nihari", lunch: "Chicken Pulao", dinner: "Zarda Kabab" },
  { day: "Saturday", breakfast: "Chai Biscuits", lunch: "Qorma", dinner: "Moong Daal" },
  { day: "Sunday", breakfast: "Haleem", lunch: "Bhindi Gosht", dinner: "Paratha, Salad" }
];

const defaultTimings = [
  { meal: "Breakfast", time: "7:30 AM - 9:00 AM", icon: "🌅" },
  { meal: "Lunch", time: "1:00 PM - 2:30 PM", icon: "☀️" },
  { meal: "Dinner", time: "8:00 PM - 9:30 PM", icon: "🌙" }
];

const defaultRules = [
  "⏰ Be on time for meals",
  "🚫 No food waste allowed",
  "🧼 Keep dining area clean",
  "✋ Wash hands before eating"
];

const MessManagement = () => {
  const [activeTab, setActiveTab] = useState('daily');
  const [weeklyMenu, setWeeklyMenu] = useState(defaultWeeklyMenu);
  const [timings, setTimings] = useState(defaultTimings);
  const [rules, setRules] = useState(defaultRules);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const staff = [
    { name: "Shahid Iqbal", role: "Mess Manager", contact: "0300-1234567", img: "👨‍💼" },
    { name: "Fatima Bibi", role: "Head Cook", contact: "0301-2345678", img: "👩‍🍳" },
    { name: "Rashid Mahmood", role: "Assistant Cook", contact: "0302-3456789", img: "👨‍🍳" },
    { name: "Kareem Bakhsh", role: "Helper", contact: "0303-4567890", img: "👨" },
    { name: "Samina Parveen", role: "Cleaning", contact: "0304-5678901", img: "👩" }
  ];

  useEffect(() => {
    const loadMessData = async () => {
      try {
        const res = await API.get("/mess");
        setWeeklyMenu(res.data.weeklyMenu);
        setTimings(res.data.timings.map((item, idx) => ({ ...item, icon: defaultTimings[idx]?.icon || "" })));
        setRules(res.data.rules);
      } catch (err) {
        console.error("Failed to load mess menu", err);
      } finally {
        setLoading(false);
      }
    };

    loadMessData();
  }, []);

  const dayIndex = new Date().getDay();
  const todayIndex = dayIndex === 0 ? 6 : dayIndex - 1;
  const todayMenu = weeklyMenu[todayIndex] || defaultWeeklyMenu[0];

  const handleWeeklyChange = (index, field, value) => {
    const updated = [...weeklyMenu];
    updated[index] = { ...updated[index], [field]: value };
    setWeeklyMenu(updated);
  };

  const handleTimingChange = (index, value) => {
    const updated = [...timings];
    updated[index] = { ...updated[index], time: value };
    setTimings(updated);
  };

  const handleRuleChange = (index, value) => {
    const updated = [...rules];
    updated[index] = value;
    setRules(updated);
  };

  const addRule = () => setRules([...rules, ""]);

  const saveChanges = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await API.put("/mess", { weeklyMenu, timings, rules });
      setMessage("Mess menu updated successfully.");
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || "Could not save changes. Try again.";
      console.error("Save error", err.response || err);
      setMessage(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mess-layout">

      {/* ✅ Sidebar added */}
      <AdminSidebar />

      {/* Main Content */}
      <div className="mess-modern main-content">

        {/* Header */}
        <div className="mess-header">
          <h1>
            <span className="header-icon">🍽️</span>
            Hostel Mess Management
          </h1>
          <p>Fresh & Healthy Pakistani Cuisine</p>
        </div>

        {/* Today's Special */}
        <div className="today-special">
          <div className="special-card">
            <div className="special-icon">🍳</div>
            <h3>Breakfast</h3>
            <p>{todayMenu.breakfast}</p>
          </div>
          <div className="special-card">
            <div className="special-icon">🍗</div>
            <h3>Lunch</h3>
            <p>{todayMenu.lunch}</p>
          </div>
          <div className="special-card">
            <div className="special-icon">🥘</div>
            <h3>Dinner</h3>
            <p>{todayMenu.dinner}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs">
          <button
            className={activeTab === 'daily' ? 'tab active' : 'tab'}
            onClick={() => setActiveTab('daily')}
          >
            📅 Weekly Menu
          </button>

          <button
            className={activeTab === 'staff' ? 'tab active' : 'tab'}
            onClick={() => setActiveTab('staff')}
          >
            👥 Staff
          </button>

          <button
            className={activeTab === 'info' ? 'tab active' : 'tab'}
            onClick={() => setActiveTab('info')}
          >
            ⏰ Info & Rules
          </button>
        </div>

        {activeTab === 'daily' && (
          <>
            <div className="action-bar">
              <button className="primary-btn" onClick={saveChanges} disabled={saving || loading}>
                {saving ? 'Saving...' : 'Save Menu'}
              </button>
              {message && <span className="save-message">{message}</span>}
            </div>
            <div className="table-wrapper">
              <table className="week-menu-table">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Breakfast</th>
                    <th>Lunch</th>
                    <th>Dinner</th>
                  </tr>
                </thead>
                <tbody>
                  {weeklyMenu.map((item, idx) => (
                    <tr key={idx}>
                      <td>{item.day}</td>
                      <td>
                        <input
                          className="editable-input"
                          value={item.breakfast}
                          onChange={(e) => handleWeeklyChange(idx, 'breakfast', e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          className="editable-input"
                          value={item.lunch}
                          onChange={(e) => handleWeeklyChange(idx, 'lunch', e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          className="editable-input"
                          value={item.dinner}
                          onChange={(e) => handleWeeklyChange(idx, 'dinner', e.target.value)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === 'staff' && (
          <div className="staff-grid">
            {staff.map((member, idx) => (
              <div className="staff-card" key={idx}>
                <div className="staff-avatar">{member.img}</div>
                <div className="staff-details">
                  <h4>{member.name}</h4>
                  <p className="staff-role">{member.role}</p>
                  <p className="staff-contact">📞 {member.contact}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'info' && (
          <div className="info-section">
            <div className="timings-card">
              <h3>⏰ Mess Timings</h3>
              {timings.map((item, idx) => (
                <div className="timing-row" key={idx}>
                  <span className="timing-icon">{item.icon}</span>
                  <span className="timing-meal">{item.meal}</span>
                  <span className="timing-time">{item.time}</span>
                </div>
              ))}
            </div>

            <div className="rules-card">
              <h3>📋 Mess Rules</h3>
              <ul>
                {rules.map((rule, idx) => (
                  <li key={idx}>
                    <input
                      className="rule-input"
                      value={rule}
                      onChange={(e) => handleRuleChange(idx, e.target.value)}
                    />
                  </li>
                ))}
              </ul>
              <button type="button" className="secondary-btn" onClick={addRule}>
                + Add Rule
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default MessManagement;