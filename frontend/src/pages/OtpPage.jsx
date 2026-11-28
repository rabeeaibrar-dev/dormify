import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/OtpPage.css";

const OtpPage = () => {
  const navigate = useNavigate();
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [timer, setTimer] = useState(120);
  const [canResend, setCanResend] = useState(false);
  const inputsRef = useRef([]);

  const email = localStorage.getItem("signup_email") || "user@gmail.com";

  useEffect(() => {
    if (timer <= 0) { setCanResend(true); return; }
    const interval = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleChange = (index, value) => {
    if (!/^[0-9]?$/.test(value)) return;
    const updated = [...otpDigits];
    updated[index] = value;
    setOtpDigits(updated);
    setErrorMsg("");
    if (value && index < 5) inputsRef.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0)
      inputsRef.current[index - 1]?.focus();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const updated = ["", "", "", "", "", ""];
    for (let i = 0; i < pasted.length; i++) updated[i] = pasted[i];
    setOtpDigits(updated);
    inputsRef.current[Math.min(pasted.length, 5)]?.focus();
  };

  const isFilled = otpDigits.every((d) => d !== "");

  const handleVerify = async () => {
    setErrorMsg(""); setSuccessMsg(""); setLoading(true);
    const otp = otpDigits.join("");
    try {
      const res = await fetch("http://localhost:5000/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMsg(data.message || "Email verified successfully! Redirecting...");
        setTimeout(() => navigate("/login"), 2500);
      } else {
        setErrorMsg(data.message || "Invalid OTP. Please try again.");
        setOtpDigits(["", "", "", "", "", ""]);
        inputsRef.current[0]?.focus();
      }
    } catch {
      setErrorMsg("Server not connected. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setErrorMsg(""); setSuccessMsg("");
    try {
      const res = await fetch("http://localhost:5000/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMsg("New OTP sent to your email!");
        setTimer(30); setCanResend(false);
        setOtpDigits(["", "", "", "", "", ""]);
        inputsRef.current[0]?.focus();
      } else {
        setErrorMsg(data.message || "Failed to resend OTP.");
      }
    } catch {
      setErrorMsg("Server not connected.");
    }
  };

  return (
    <div className="otp-container">
      <div className="otp-card">

        <div className="otp-icon-circle">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#c2185b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="2"/>
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
          </svg>
        </div>

        <h2 className="otp-title">Verify your email</h2>
        <p className="otp-subtitle">We sent a 6-digit code to</p>
        <div className="otp-email-badge">{email}</div>

        <div className="otp-inputs" onPaste={handlePaste}>
          {otpDigits.map((digit, i) => (
            <input
              key={i}
              ref={(el) => (inputsRef.current[i] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className={`otp-box ${digit ? "filled" : ""}`}
            />
          ))}
        </div>

        {errorMsg && <div className="otp-error">⚠ {errorMsg}</div>}
        {successMsg && <div className="otp-success">✔ {successMsg}</div>}

        <button className="otp-btn" onClick={handleVerify} disabled={!isFilled || loading}>
          {loading ? "Verifying..." : "Verify OTP"}
        </button>

        <div className="otp-resend">
          {canResend ? (
            <p>Didn't receive the code?{" "}
              <span className="resend-link" onClick={handleResend}>Resend OTP</span>
            </p>
          ) : (
            <p className="timer-text">Resend available in <b>{timer}s</b></p>
          )}
        </div>

      </div>
    </div>
  );
};

export default OtpPage;