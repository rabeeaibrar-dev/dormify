import React from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Home.css";

import banner from "../assets/banner.png";
import campus1 from "../assets/campus1.png";
import campus3 from "../assets/campus3.png";
import room from "../assets/room1.png";
import hostelIcon from "../assets/illustration.png";

import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

import { FaThumbsUp, FaUserShield, FaBed, FaTools, FaClock } from "react-icons/fa";

export default function Home() {

  const navigate = useNavigate();

  const handleGetStarted = () => {
    navigate("/dashboard-options");
  };

  const settings = {
    dots: true,
    infinite: true,
    speed: 500,
    slidesToShow: 3,
    slidesToScroll: 1,
    arrows: true
  };

  return (
    <div className="home-page">

      {/* Welcome Section */}
      <section className="welcome-section">
        <div className="welcome-text">
          <h2>Welcome to our Site!</h2>
          <p>
            “A heartfelt welcome to our home. May you always feel like you're among family here.”
          </p>

          <button className="btn-get-started" onClick={handleGetStarted}>
            Get Started
          </button>
        </div>

        <div className="welcome-image">
          <img src={banner} alt="Hostel Banner" />
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="mission-vision">

        <div className="mission">
          <h3>Our Mission</h3>
          <p>
            “To provide a safe, comfortable, and well-managed living environment
            where students feel at home away from home.”
          </p>
        </div>

        <div className="divider"></div>

        <div className="vision">
          <h3>Our Vision</h3>
          <p>
            “To become the most trusted and innovative hostel management platform
             that combines innovation, transparency, and secure real-time tracking to ensure safety, comfort, and operational excellence for students, parents, and administrators.”
          </p>
        </div>

      </section>

      {/* Image Cards */}
      <section className="image-cards">

        <div className="card">
          <img src={campus1} alt="campus1" />
          <p>Home is where the Hostel is</p>
        </div>

        <div className="card">
          <img src={campus3} alt="campus3" />
          <p>Strangers to family</p>
        </div>

        <div className="card">
          <img src={room} alt="room1" />
          <p>Live, Learn, and Grow Together</p>
        </div>

      </section>

      {/* Features Slider Section */}

      <section className="features-section">

        <h2 className="features-title">Elevate your Lifestyle</h2>

        <Slider {...settings}>

          <div className="feature-card">
            <div className="icon-circle blue">
              <FaThumbsUp />
            </div>
            <h3>Smart Management</h3>
            <p>Digital system for easy hostel management.</p>
          </div>

          <div className="feature-card">
            <div className="icon-circle pink">
              <FaBed />
            </div>
            <h3>Comfortable Rooms</h3>
            <p>Clean and comfortable living environment.</p>
          </div>

          <div className="feature-card">
            <div className="icon-circle blue">
              <FaUserShield />
            </div>
            <h3>Secure Hostel</h3>
            <p>Students safety and security are our priority.</p>
          </div>

          <div className="feature-card">
            <div className="icon-circle pink">
              <FaTools />
            </div>
            <h3>Maintenance Support</h3>
            <p>Quick complaint and maintenance handling.</p>
          </div>

          <div className="feature-card">
            <div className="icon-circle blue">
              <FaClock />
            </div>
            <h3>24/7 Monitoring</h3>
            <p>Hostel activities monitored digitally.</p>
          </div>

        </Slider>

      </section>

      {/* Why Choose Us */}

      <section className="why-choose">

        <div className="why-text">
          <h3>Why Choose Our Hostel Management System?</h3>

          <p>
            Managing a hostel has never been this simple. Our Hostel Management System
            brings all operations such as room allotment, fee tracking, student records,
            and maintenance requests into one smart digital platform. It saves time,
            reduces paperwork, and ensures a smooth and transparent hostel experience
            for both students and administrators.
          </p>
        </div>

        <div className="why-img">
          <img src={hostelIcon} alt="Hostel Illustration" />
        </div>

      </section>

    </div>
  );
}