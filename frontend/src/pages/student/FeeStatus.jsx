import React, { useRef, useState, useEffect } from "react";
import axios from "axios";
import StudentSidebar from "../../components/StudentSidebar";
import "../../styles/student/FeeStatus.css";

const FeeStatus = () => {
  const fileInputRef = useRef(null);

  const [feeData, setFeeData] = useState(null);
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);

  // ======================
  // FETCH MY FEES (SAFE VERSION)
  // ======================
  const fetchFee = async () => {
    try {
      setLoading(true);

      const token = localStorage.getItem("token");

      const res = await axios.get("http://localhost:5000/api/fees/my/fees", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log("MY FEES:", res.data);

      // SAFE: latest fee record for THIS student
      const myFee = res.data?.length ? res.data[0] : null;

      setFeeData(myFee);

      if (myFee?.challan_url) {
        setImage(`http://localhost:5000${myFee.challan_url}`);
      }

    } catch (error) {
      console.log("Fee fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  // ======================
  // UPLOAD CHALLAN (FIXED)
  // ======================
  const handleFileChange = async (e) => {
    const file = e.target.files[0];

    if (!file || !feeData) return;

    try {
      const token = localStorage.getItem("token");

      // preview
      setImage(URL.createObjectURL(file));

      const formData = new FormData();
      formData.append("challan", file);
      formData.append("fee_id", feeData.id);

      await axios.post(
        "http://localhost:5000/api/challans/upload",
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      alert("Challan uploaded successfully!");
      fetchFee();

    } catch (error) {
      console.log("Upload error:", error);
      alert("Upload failed");
    }
  };

  // open file picker
  const handleClick = () => {
    fileInputRef.current?.click();
  };

  useEffect(() => {
    fetchFee();
  }, []);

  // loading
  if (loading) {
    return (
      <div className="layout">
        <StudentSidebar />
        <p>Loading...</p>
      </div>
    );
  }

  // no data
  if (!feeData) {
    return (
      <div className="layout">
        <StudentSidebar />
        <p>No fee record found</p>
      </div>
    );
  }

  // UI
  return (
    <div className="layout">
      <StudentSidebar />

      <div className="fee-page">
        <h2 className="fee-title">Fee Status</h2>

        <div className="fee-card">

          <div className="fee-row">
            <span>Month</span>
            <strong>{feeData.month_label || feeData.month || "Current Month"}</strong>
          </div>

          <div className="fee-row">
            <span>Amount</span>
            <strong>Rs. {feeData.amount}</strong>
          </div>

          <div className="fee-row">
            <span>Payment Status</span>
            <strong className={`status-pill ${(feeData.status || "Unpaid").toLowerCase()}`}>
              {feeData.status || "Unpaid"}
            </strong>
          </div>

          <div className="fee-row">
            <span>Verification Status</span>
            <strong>{feeData.verification_status || feeData.challan_status || "Pending Verification"}</strong>
          </div>

          <div className="fee-row">
            <span>Due Date</span>
            <strong>{new Date(feeData.due_date).toLocaleDateString('en-GB')}</strong>
          </div>

          <div className="fee-row">
            <span>Bank Account</span>
            <strong className="bank-account">HBL PK00003192314738</strong>
          </div>

          <div className="fee-row">
            <span>Payment Instructions</span>
            <strong className="payment-instructions">
              {feeData.payment_instructions || "Please transfer the fee to the provided bank account and upload payment proof for verification."}
            </strong>
          </div>

          <div className="fee-row">
            <span>Challan</span>
            <strong>{image ? "Uploaded" : "Not Uploaded"}</strong>
          </div>

          <button className="upload-btn" onClick={handleClick}>
            Upload Challan
          </button>

          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            onChange={handleFileChange}
            style={{ display: "none" }}
          />

          {image && (
            <div style={{ marginTop: "15px" }}>
              <img
                src={image}
                alt="Challan"
                style={{
                  width: "100%",
                  borderRadius: "10px",
                  border: "1px solid #ddd",
                }}
              />
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default FeeStatus;