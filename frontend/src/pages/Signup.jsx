import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Signup.css";
import girlImage from "../assets/girl-illustration.png";

const SignupPage = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "",
    student_email: "", // Only required when role is parent
    accept: false,
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.accept) {
      alert("Please accept terms first");
      return;
    }

    // If parent role selected, child email is required
    if (formData.role === "parent" && !formData.student_email) {
      alert("Please enter your child's email address");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("http://localhost:5000/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role: formData.role,
          student_email: formData.role === "parent" ? formData.student_email : null,
        }),
      });

      const data = await res.json();
      console.log("Response:", data);

      if (res.ok) {
        alert("OTP sent to your email ✔");
        localStorage.setItem("signup_email", formData.email);
        navigate("/otp");
      } else {
        alert(data.message || "Signup failed");
      }
    } catch (error) {
      console.log(error);
      alert("Server not connected");
    } finally {
      setLoading(false);
    }
  };

  // Disable signup button if required fields are empty
  const isDisabled =
    !formData.name ||
    !formData.email ||
    !formData.password ||
    !formData.role ||
    !formData.accept ||
    (formData.role === "parent" && !formData.student_email); // Extra check for parent role

  return (
    <div className="signup-container">

      <div className="left-section">
        <h2 className="tagline">Let's Make it happen Together !</h2>
        <img src={girlImage} alt="Illustration" className="signup-illustration" />
      </div>

      <div className="right-section">
        <div className="signup-card">
          <h2>Create an Account</h2>

          <form onSubmit={handleSubmit} className="signup-form">

            <input
              type="text"
              name="name"
              placeholder="Name"
              value={formData.name}
              onChange={handleChange}
              required
            />

            <input
              type="email"
              name="email"
              placeholder="Email"
              value={formData.email}
              onChange={handleChange}
              required
            />

            <input
              type="password"
              name="password"
              placeholder="Password"
              value={formData.password}
              onChange={handleChange}
              required
            />

            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              required
              className="role-select"
            >
              <option value="" disabled>Select Role</option>
              <option value="student">Student</option>
              <option value="parent">Parent</option>
            </select>

            {/* Show child email field only when parent role is selected */}
            {formData.role === "parent" && (
              <input
                type="email"
                name="student_email"
                placeholder="Enter your child's registered email"
                value={formData.student_email}
                onChange={handleChange}
                required
              />
            )}

            <div className="terms">
              <input
                type="checkbox"
                name="accept"
                checked={formData.accept}
                onChange={handleChange}
              />
              <label>
                Creating your account means you accept Terms & Conditions.
              </label>
            </div>

            <button
              type="submit"
              className="signup-btn"
              disabled={isDisabled || loading}
            >
              {loading ? "Creating..." : "Signup"}
            </button>

            <div className="login-box">
              <p>
                Already have an account?{" "}
                <span className="login-link" onClick={() => navigate("/login")}>
                  Login here
                </span>
              </p>
            </div>

          </form>
        </div>
      </div>

    </div>
  );
};

export default SignupPage;