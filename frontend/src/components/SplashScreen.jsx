import React from "react";
import "./SplashScreen.css";
import logo from "../assets/logo1.png";

const SplashScreen = () => {
  return (
    <div className="splash-container">
      <img src={logo} alt="Dormify Logo" className="splash-logo" />
    </div>
  );
};

export default SplashScreen;