import AdminSidebar from "../../components/AdminSidebar";
import "../../styles/admin/FeeManagement.css";
import { useState, useEffect } from "react";
import axios from "axios";

const FeeManagement = () => {
  const [fees, setFees] = useState([]);
  const [challans, setChallans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("fees");

  const token = localStorage.getItem("token");

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  // =========================
  // FETCH FEES
  // =========================
  const fetchFees = async () => {
    try {
      setLoading(true);

      const res = await axios.get(
        "http://localhost:5000/api/fees",
        { headers }
      );

      setFees(res.data);
    } catch (error) {
      console.log("Fetch fees error:", error);
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // FETCH CHALLANS
  // =========================
  const fetchChallans = async () => {
    try {
      setLoading(true);

      const res = await axios.get(
        "http://localhost:5000/api/challans",
        { headers }
      );

      setChallans(res.data);
    } catch (error) {
      console.log("Fetch challans error:", error);
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // GENERATE MONTHLY FEES
  // =========================
  const generateFees = async () => {
    try {
      await axios.post(
        "http://localhost:5000/api/fees/generate",
        {},
        { headers }
      );

      alert("Monthly fees generated successfully!");
      fetchFees();
    } catch (error) {
      console.log("Generate fees error:", error);
    }
  };

  // =========================
  // DELETE FEE
  // =========================
  const deleteFee = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this fee?"
    );

    if (!confirmDelete) return;

    try {
      await axios.delete(
        `http://localhost:5000/api/fees/${id}`,
        { headers }
      );

      fetchFees();
    } catch (error) {
      console.log("Delete fee error:", error);
    }
  };

  // =========================
  // UPDATE CHALLAN STATUS
  // =========================
  const updateChallanStatus = async (id, status) => {
    try {
      await axios.put(
        `http://localhost:5000/api/challans/${id}`,
        { status },
        { headers }
      );

      alert(`Challan marked as ${status}`);

      fetchChallans();
      fetchFees();
    } catch (error) {
      console.log("Update challan error:", error);
    }
  };

  // =========================
  // USE EFFECT
  // =========================
  useEffect(() => {
    fetchFees();
    fetchChallans();
  }, []);

  return (
    <div>
      <AdminSidebar />

      <div className="fee-main">
        <h1>Fee Management</h1>
        <p className="subtitle">
          Manage hostel fee records and challans
        </p>

        {/* ========================= */}
        {/* TABS */}
        {/* ========================= */}
        <div className="fee-tabs">
          <button
            className={
              activeTab === "fees" ? "tab active" : "tab"
            }
            onClick={() => setActiveTab("fees")}
          >
            Monthly Fees
          </button>

          <button
            className={
              activeTab === "challans" ? "tab active" : "tab"
            }
            onClick={() => setActiveTab("challans")}
          >
            Challan Verification
          </button>
        </div>

        {/* ========================= */}
        {/* FEES TAB */}
        {/* ========================= */}
        {activeTab === "fees" && (
          <>
            <button
              className="generate-btn"
              onClick={generateFees}
            >
              Generate Monthly Fees
            </button>

            {loading ? (
              <p>Loading...</p>
            ) : (
              <table className="fee-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Roll No</th>
                    <th>Amount</th>
                    <th>Month Challan</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {fees.length === 0 ? (
                    <tr>
                      <td colSpan="6">
                        No fee records found
                      </td>
                    </tr>
                  ) : (
                    fees.map((fee) => (
                      <tr key={fee.id}>
                        <td>{fee.name}</td>
                        <td>{fee.roll_no}</td>
                        <td>Rs. {fee.amount}</td>
                        <td>{fee.month_label || new Date(fee.due_date).toLocaleDateString('en-GB')}</td>

                        <td>
                          <span
                            className={
                              fee.status === "Paid"
                                ? "status paid"
                                : fee.status === "Rejected"
                                ? "status rejected"
                                : "status unpaid"
                            }
                          >
                            {fee.status || "Unpaid"}
                          </span>
                        </td>

                        <td>
                          <button
                            className="delete-btn"
                            onClick={() =>
                              deleteFee(fee.id)
                            }
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </>
        )}

        {/* ========================= */}
        {/* CHALLAN TAB */}
        {/* ========================= */}
        {activeTab === "challans" && (
          <>
            <h3>Pending Challan Verifications</h3>

            {loading ? (
              <p>Loading...</p>
            ) : (
              <table className="fee-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Roll No</th>
                    <th>Amount</th>
                    <th>Month Challan</th>
                    <th>Challan</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {challans.length === 0 ? (
                    <tr>
                      <td colSpan="7">
                        No challans uploaded yet
                      </td>
                    </tr>
                  ) : (
                    challans.map((c) => (
                      <tr key={c.id}>
                        <td>{c.name}</td>
                        <td>{c.roll_no}</td>
                        <td>Rs. {c.amount}</td>
                        <td>{c.month_label || new Date(c.due_date).toLocaleDateString('en-GB')}</td>

                        {/* VIEW CHALLAN */}
                        <td>
                          {c.challan_url ? (
                            <a
                              href={`http://localhost:5000${c.challan_url}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="view-challan-btn"
                            >
                              View Slip
                            </a>
                          ) : (
                            <span>No Upload</span>
                          )}
                        </td>

                        {/* STATUS */}
                        <td>
                          <span
                            className={
                              c.status === "Verified" || c.status === "Paid"
                                ? "status paid"
                                : c.status === "Rejected"
                                ? "status rejected"
                                : "status unpaid"
                            }
                          >
                            {c.status || "Pending Verification"}
                          </span>
                        </td>

                        {/* ACTIONS */}
                        <td>
                          {c.challan_url === null || c.challan_url === undefined ? null : c.status === "Pending Verification" ? (
                            <div
                              style={{
                                display: "flex",
                                gap: "8px",
                              }}
                            >
                              <button
                                className="pay-btn"
                                onClick={() =>
                                  updateChallanStatus(
                                    c.id,
                                    "Verified"
                                  )
                                }
                              >
                                ✅ Verify
                              </button>

                              <button
                                className="delete-btn"
                                onClick={() =>
                                  updateChallanStatus(
                                    c.id,
                                    "Rejected"
                                  )
                                }
                              >
                                ❌ Reject
                              </button>
                            </div>
                          ) : null}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default FeeManagement;