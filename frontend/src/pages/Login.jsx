import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaUser, FaLock, FaEye, FaEyeSlash } from "react-icons/fa";
import "../styles/Login.css";
import loginImage from "../assets/login-illustration.png";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState("student");

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const res = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok || data.message !== "Login successful" || !data.token) {
        alert(data.message || "Login failed");
        return;
      }

      const userRole = data.user.role;

      if (role !== userRole) {
        alert("Wrong role selected. Please choose the role that matches your account.");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      if (userRole === "admin") {
        navigate("/admin-dashboard");
      } else if (userRole === "student") {
        navigate("/student-dashboard");
      } else if (userRole === "parent") {
        navigate("/parent-dashboard");
      }

    } catch (error) {
      console.log(error);
      alert("Server error");
    }
  };

  return (
    <div className="login-page">

      <div className="login-left">
        <h2>Login Here</h2>

        <form className="login-form" onSubmit={handleLogin}>

          <div className="input-box">
            <FaUser className="icon" />
            <input
              type="email"
              className="input-field"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="input-box password-box">
            <FaLock className="icon" />
            <input
              type={showPassword ? "text" : "password"}
              className="input-field password-input"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </button>
          </div>

          {/* Role Dropdown Added */}
          <div className="input-box">
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              required
              className="role-select"
            >
              <option value="admin">Admin</option>
              <option value="student">Student</option>
              <option value="parent">Parent</option>
            </select>
          </div>

          <button type="submit" className="login-btn">
            Login
          </button>

        </form>
      </div>

      <div className="login-right">
        <h3>Nice to see you again</h3>
        <p>Welcome Back!</p>
        <img src={loginImage} alt="login" className="login-illustration" />
      </div>

    </div>
  );
}