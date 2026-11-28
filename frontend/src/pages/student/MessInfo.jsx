import React, { useState, useEffect } from "react";
import StudentSidebar from "../../components/StudentSidebar";
import API from "../../services/api";
import { weeklyMenu as defaultMenu, timings as defaultTimings, rules as defaultRules } from "../../data/messData";
import "../../styles/student/MessInfo.css";

const MessInfo = () => {
  const [weeklyMenu, setWeeklyMenu] = useState(defaultMenu);
  const [timings, setTimings] = useState(defaultTimings);
  const [rules, setRules] = useState(defaultRules);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMessData = async () => {
      try {
        const res = await API.get("/mess");
        setWeeklyMenu(res.data.weeklyMenu || defaultMenu);
        setTimings(res.data.timings || defaultTimings);
        setRules(res.data.rules || defaultRules);
      } catch (err) {
        console.error("Could not load mess data", err);
      } finally {
        setLoading(false);
      }
    };

    loadMessData();
  }, []);

  return (
    <div className="mess-container">

      {/* SIDEBAR */}
      <StudentSidebar />

      <h2 className="title">Mess & Meal Information</h2>

      <div className="card">
        <h3>Mess Timings</h3>
        {loading ? (
          <p>Loading mess timings…</p>
        ) : (
          timings.map((item, index) => (
            <div className="timing-row" key={index}>
              <strong>{item.meal}:</strong> {item.time}
            </div>
          ))
        )}
      </div>

      <div className="card">
        <h3>Weekly Menu</h3>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Day</th>
                <th>Breakfast</th>
                <th>Lunch</th>
                <th>Dinner</th>
              </tr>
            </thead>
            <tbody>
              {weeklyMenu.map((item, index) => (
                <tr key={index}>
                  <td>{item.day}</td>
                  <td>{item.breakfast}</td>
                  <td>{item.lunch}</td>
                  <td>{item.dinner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card rules-card">
        <h3>Mess Rules</h3>
        {loading ? (
          <p>Loading rules…</p>
        ) : (
          <ul>
            {rules.map((rule, index) => (
              <li key={index}>{rule}</li>
            ))}
          </ul>
        )}
      </div>

    </div>
  );
};

export default MessInfo;