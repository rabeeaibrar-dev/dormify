import React, { useState } from "react";
import "../styles/Gallery.css";
import room1 from "../assets/room1.png";
import room2 from "../assets/room2.png";
import room3 from "../assets/room3.png";
import facility1 from "../assets/facility1.png";
import facility2 from "../assets/facility2.png";
import facility3 from "../assets/facility3.png";
import facility4 from "../assets/facility4.png";
import facility5 from "../assets/facility5.png";
import facility6 from "../assets/facility6.png";
import facility7 from "../assets/facility7.png";
import event1 from "../assets/event1.png";
import event2 from "../assets/event2.png";
import event3 from "../assets/event3.png";
import campus1 from "../assets/campus1.png";
import campus2 from "../assets/campus2.png";
import campus3 from "../assets/campus3.png";

const Gallery = () => {
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = ["All", "Rooms", "Facilities", "Events", "Campus", "Address"];

  const images = [
    // Rooms
    { id: 1, category: "Rooms", src: room1, caption: "Spacious Single Room" },
    { id: 2, category: "Rooms", src: room2, caption: "Trio Sharing Room" },
    { id: 3, category: "Rooms", src: room3, caption: "Double Sharing Room" },

    // Facilities
    { id: 4, category: "Facilities", src: facility1, caption: "Modern Gym Area" },
    { id: 5, category: "Facilities", src: facility2, caption: "Dining Hall" },
    { id: 6, category: "Facilities", src: facility3, caption: "Library Space" },
    { id: 7, category: "Facilities", src: facility4, caption: "Kitchen" },
    { id: 8, category: "Facilities", src: facility5, caption: "Laundry" },
    { id: 9, category: "Facilities", src: facility6, caption: "Pray Room" },
    { id: 10, category: "Facilities", src: facility7, caption: "Lavatory" },

    // Events
    { id: 11, category: "Events", src: event1, caption: "Cultural Night" },
    { id: 12, category: "Events", src: event2, caption: "Welcome Party" },
    { id: 13, category: "Events", src: event3, caption: "Annual Gathering" },

    // Campus
    { id: 14, category: "Campus", src: campus1, caption: "Main Building" },
    { id: 15, category: "Campus", src: campus2, caption: "Hostel Courtyard" },
    { id: 16, category: "Campus", src: campus3, caption: "Reception Area" },
  ];

  const filteredImages =
    selectedCategory === "All"
      ? images
      : images.filter((img) => img.category === selectedCategory);

  return (
    <div className="gallery-container">
      <h2 className="gallery-title">Our Hostel Gallery</h2>
      <p className="gallery-desc">
        Explore our hostel rooms, modern facilities, and campus life.
      </p>

      {/* Category Buttons */}
      <div className="gallery-categories">
        {categories.map((cat) => (
          <button
            key={cat}
            className={`category-btn ${selectedCategory === cat ? "active" : ""}`}
            onClick={() => setSelectedCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Image/Grid Section */}
      <div className="gallery-grid">
        {selectedCategory !== "Address"
          ? filteredImages.map((img) => (
              <div className="gallery-item" key={img.id}>
                <img src={img.src} alt={img.caption} />
                <div className="caption">{img.caption}</div>
              </div>
            ))
          : (
            <div className="hostel-map-card">
              <div className="hostel-map-header">
                <h3>Hostel Location</h3>
                <p>Queen Mary Girls School, Lahore, Pakistan</p>
              </div>
              <div className="hostel-map-frame">
                <iframe
                  title="Queen Mary Girls School Lahore"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3329.7814384678523!2d74.32424697512144!3d31.499262015331944!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3919017a23a2ba0b%3A0x6c90178faa0df78!2sQueen%20Mary%20Girls%20School%2C%20Lahore!5e0!3m2!1sen!2s!4v1700000000000"
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                ></iframe>
              </div>
              <div className="hostel-map-details">
                <p>Queen Mary Girls School</p>
                <p>Gate 1</p>
                <p>Durand Road, Lahore, Punjab, Pakistan</p>
              </div>
              <a
                className="directions-button"
                href="https://www.google.com/maps/dir/?api=1&destination=Queen+Mary+Girls+School%2C+Lahore%2C+Pakistan"
                target="_blank"
                rel="noopener noreferrer"
              >
                📍 Get Directions
              </a>
            </div>
          )}
      </div>
    </div>
  );
};

export default Gallery;