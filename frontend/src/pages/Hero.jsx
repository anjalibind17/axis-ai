import React from "react";
import { Link } from "react-router-dom";

export default function Hero() {
  return (
    <section id="home" className="hero-section">
      <div className="container py-3">
        <div className="row align-items-center g-5">
          <div className="col-lg-7">
            <span className="hero-badge">Premium AI Career Platform</span>

            <h1 className="hero-title mt-4">
              Axis AI helps you crack placements with smarter roadmaps,
              stronger resumes, AI chat, and mock interviews.
            </h1>

            <p className="hero-subtitle mt-4">
              A premium AI-powered career preparation platform for students and
              job seekers to plan, practice, and improve in one place.
            </p>

            <div className="d-flex flex-wrap gap-3 mt-4">
              <Link to="/signup" className="btn btn-info btn-lg rounded-4 px-4 fw-semibold text-dark">
                Get Started
              </Link>
              <Link to="/login" className="btn btn-outline-light btn-lg rounded-4 px-4">
                Login
              </Link>
            </div>
          </div>

          <div className="col-lg-5">
            <div className="hero-preview-card">
              <div className="preview-box">
                <h5>Resume Score</h5>
                <h2>84/100</h2>
              </div>

              <div className="preview-box">
                <h5>Roadmap Progress</h5>
                <div className="progress custom-progress mt-3">
                  <div className="progress-bar" style={{ width: "68%" }}></div>
                </div>
              </div>

              <div className="preview-box">
                <h5>Interview Score</h5>
                <h2>8.2/10</h2>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
