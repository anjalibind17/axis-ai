import React from "react";
import { Link } from "react-router-dom";

export default function CTA() {
  return (
    <section className="cta-section py-5">
      <div className="container py-4">
        <div className="cta-card text-center">
          <h2>Start building your placement strategy with Axis AI</h2>

          <p>
            Analyze your resume, generate a roadmap, practice interviews,
            and get personalized guidance from one place.
          </p>

          <div className="d-flex flex-wrap justify-content-center gap-3 mt-4">
            <Link to="/signup" className="btn btn-info btn-lg rounded-4 px-4 fw-semibold text-dark">
              Get Started
            </Link>

            <Link to="/login" className="btn btn-outline-light btn-lg rounded-4 px-4">
              Login
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}