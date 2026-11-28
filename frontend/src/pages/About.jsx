import React from "react";
import "../styles/About.css";
import aboutIcon from "../assets/aboutIcon.png"; // left illustration
import aboutroom from "../assets/aboutroom.png"; // right side image

const About = () => {
  return (
    <>
      {/* About Section */}
      <section className="about-section">
        <div className="about-left">
          <img src={aboutIcon} alt="Hostel illustration" />
        </div>

        <div className="about-right">
          <h2>ABOUT US</h2>
          <p>
            Welcome to <strong>DORMIFY</strong>,

A smart and secure Hostel Management System developed to simplify hostel operations and improve the student living experience. It provides an all-in-one platform for room management, leave and checkout requests, mess services, complaint handling, and communication between students, parents, and hostel administration. With its secure student tracking and monitoring features, Dormify helps maintain safety, transparency, and accountability while ensuring efficient hostel management and a comfortable environment for students.

          </p>
        </div>
      </section>

      {/* Details Section */}
      <section className="about-details">
        <div className="details-left">
          <p>
            We believe that a hostel isn’t just a building — it’s a second home.
            That’s why our system focuses on creating a smooth, transparent, and
            stress-free environment for everyone.
          </p>
          <p>
            With a clean interface, modern tools, and a touch of innovation,
            Dormify transforms ordinary hostel management into an effortless
            digital experience.
          </p>
          <p className="quote"><strong>“Smart Management. Better Living.”</strong></p>
        </div>

        <div className="details-right">
          <img src={aboutroom} alt="Room" />
        </div>
      </section>
    </>
  );
};

export default About;