import React, { useState } from "react";
import "./Navbar.css";
import { NavLink, Link } from "react-router-dom";
import logo from "../assets/logo1.png";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);
  const openMenu = () => setMenuOpen(true);

  return (
    <header className="navbar">
      <div className="hamburger" onClick={openMenu}>
        ☰
      </div>

      <div className="nav-left">
        <img src={logo} alt="logo" className="logo" />
      </div>

      <div
        className={`menu-overlay ${menuOpen ? "active" : ""}`}
        onClick={closeMenu}
        aria-hidden={!menuOpen}
      />

      <nav className={`nav-center ${menuOpen ? "active" : ""}`}>
        <button
          type="button"
          className="close-btn"
          onClick={closeMenu}
          aria-label="Close menu"
        >
          ×
        </button>

        <NavLink to="/" className="nav-link" onClick={closeMenu}>
          Home
        </NavLink>

        <NavLink to="/about" className="nav-link" onClick={closeMenu}>
          About
        </NavLink>

        <NavLink to="/contact" className="nav-link" onClick={closeMenu}>
          Contact Us
        </NavLink>

        <NavLink to="/gallery" className="nav-link" onClick={closeMenu}>
          Gallery
        </NavLink>

        <NavLink to="/FAQ" className="nav-link" onClick={closeMenu}>
          FAQ
        </NavLink>
      </nav>

      <div className="nav-right">
        <Link to="/login" className="btn-login">
          Login
        </Link>

        <Link to="/signup" className="btn-signup">
          Signup
        </Link>
      </div>
    </header>
  );
}
