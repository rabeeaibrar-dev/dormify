import { useEffect, useState } from "react";
import ParentSidebar from "../../components/ParentSidebar";
import "../../styles/parent/ChildFeeStatus.css";

const getAuthHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const formatMonth = (dueDate) => {
  if (!dueDate) return "—";
  return new Date(dueDate).toLocaleDateString("en-PK", { month: "long", year: "numeric" });
};

const formatDueDate = (dueDate) => {
  if (!dueDate) return "—";
  return new Date(dueDate).toLocaleDateString("en-PK");
};

const ChildFeeStatus = () => {
  const [feeData, setFeeData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFees = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/fees/parent/child", getAuthHeader());
        const data = await res.json();
        if (res.ok && Array.isArray(data)) setFeeData(data);
      } catch (err) {
        console.error("Fee fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchFees();
  }, []);

  return (
    <div className="child-fee-page">
      <ParentSidebar />

      <div className="parent-main">
        <h2 className="title">Child Fee Status</h2>

        {loading ? (
          <p>Loading...</p>
        ) : feeData.length === 0 ? (
          <p>No fee records found</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Amount</th>
                  <th>Due Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {feeData.map((fee) => (
                  <tr key={fee.id}>
                    <td>{fee.month_label || formatMonth(fee.due_date)}</td>
                    <td>Rs. {Number(fee.amount).toLocaleString()}</td>
                    <td>{formatDueDate(fee.due_date)}</td>
                    <td>
                      <span className={fee.status === "Paid" ? "paid" : "unpaid"}>
                        {fee.status || "Unpaid"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChildFeeStatus;
