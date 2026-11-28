import React, { useState } from "react";
import axios from "axios";
import { FaUser, FaCommentDots } from "react-icons/fa";
import { MdEmail } from "react-icons/md";

import "../styles/Contact.css";
import contactImage from "../assets/contact.png";

const Contact = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: ""
  });
  const [feedback, setFeedback] = useState({ message: "", type: "" });

  // handle input change
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // handle submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const res = await axios.post(
        "http://localhost:5000/api/contact",
        formData
      );

      alert(res.data.msg);

      // clear form
      setFormData({ name: "", email: "", message: "" });

    } catch (error) {
      console.log(error?.response?.data || error);
      setFeedback({
        message: error?.response?.data?.msg || "Something went wrong",
        type: "error"
      });
    }
  };

  return (
    <div className="contact-container">
      {/* Banner */}
      <div
        className="banner"
        style={{ backgroundImage: `url(${contactImage})` }}
      >
      </div>

      {/* Contact Section */}
      <div className="contact-section">

        {/* Left side */}
        <div className="contact-left">
          <h2>Get In Touch</h2>
          <p>
            Don’t hesitate to reach out — whether it’s a question, idea, or just a hello. <br />
            We love hearing from you and making your experience better every day. <br/>
            Our team is always ready to help you make your hostel experience smoother.<br/>
          </p>
          <h3>Let's stay connected and make management easier together</h3>

          <div className="contact-social-icons">
            <a href="https://wa.me/923001234567" target="_blank" rel="noopener noreferrer">
              <i className="fab fa-whatsapp"></i>
            </a>
            <a href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer">
              <i className="fab fa-linkedin"></i>
            </a>
            <a href="https://twitter.com/" target="_blank" rel="noopener noreferrer">
              <i className="fab fa-twitter"></i>
            </a>
          </div>
        </div>

        {/* Right side */}
        <div className="contact-right">
          <form onSubmit={handleSubmit}>

            <div className="input-box">
              <FaUser className="input-icon" />
              <input
                type="text"
                placeholder="Name"
                name="name"
                value={formData.name}
                onChange={handleChange}
              />
            </div>

            <div className="input-box">
              <MdEmail className="input-icon" />
              <input
                type="email"
                placeholder="Email"
                name="email"
                value={formData.email}
                onChange={handleChange}
              />
            </div>

            <div className="input-box">
              <textarea
                placeholder="Message"
                name="message"
                value={formData.message}
                onChange={handleChange}
              ></textarea>
              <FaCommentDots className="input-icon" />
            </div>

            <button type="submit">Send Message</button>
            {feedback.message && (
              <div className={`form-feedback ${feedback.type}`}>
                {feedback.message}
              </div>
            )}

          </form>
        </div>

      </div>
    </div>
  );
};

export default Contact;