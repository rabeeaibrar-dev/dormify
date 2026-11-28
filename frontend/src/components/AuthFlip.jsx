import React, { useState } from "react";
import Login from "../pages/Login";
import Signup from "../pages/Signup";
import "../styles/AuthFlip.css";

const AuthFlip = () => {
  const [flipped, setFlipped] = useState(false);

  const handleFlip = () => {
    setFlipped(!flipped);
  };

  return (
    <div className={`auth-container ${flipped ? "flipped" : ""}`}>
      <div className="auth-card">
        <div className="front">
          <Login onFlip={handleFlip} />
        </div>
        <div className="back">
          <Signup onFlip={handleFlip} />
        </div>
      </div>
    </div>
  );
};

export default AuthFlip;
