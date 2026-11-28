import React, { useState } from "react";
import "../styles/FAQ.css";

const faqs = [
  { question: "How can a student apply for hostel accommodation?", answer: "Students are registered by the hostel administration in the system. After registration, rooms and beds are allocated digitally through the Admin dashboard." },
  { question: "How are rooms and beds allocated?", answer: "The Admin assigns rooms and beds based on availability. The system automatically updates room status in real time to prevent double allocation." },
  { question: "What facilities are managed through the system?", answer: "Dormify manages student records, room allocation, attendance tracking, fee management, complaints handling, and parent monitoring in a centralized platform." },
  { question: "How is attendance recorded and verified?", answer: "Attendance is marked through location-based check-in and check-out. The system verifies that the student is within the hostel premises before recording attendance." },
  { question: "How are hostel fees managed?", answer: "Students upload their fee challan receipts through the system. The Admin verifies the payment and updates the status accordingly. No online payment gateway is integrated." },
  { question: "How can students report complaints or maintenance issues?", answer: "Students can submit complaints directly through the system. The Admin reviews, tracks, and updates the complaint status until it is resolved." },
  { question: "Can parents monitor their child’s hostel activities?", answer: "Yes. Parents have view-only access to monitor attendance records and fee payment status, ensuring transparency and communication." },
  { question: "How does the system ensure security and data protection?", answer: "Dormify uses secure login authentication with JWT and role-based access control. Each user can only access features permitted to their role, ensuring data privacy and protection." }
];

function FAQ() {
  const [activeIndex, setActiveIndex] = useState(0); // first question open by default

  const toggleFAQ = (index) => {
    setActiveIndex(activeIndex === index ? null : index);
  };

  return (
    <div className="faq-main">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      {faqs.map((faq, index) => (
        <div
          key={index}
          className={`faq-card ${activeIndex === index ? "open" : ""}`}
          onClick={() => toggleFAQ(index)}
        >
          <div className="faq-question">{faq.question}</div>
          <div className="faq-answer">{faq.answer}</div>
        </div>
      ))}
    </div>
  );
}

export default FAQ;