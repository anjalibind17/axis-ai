import React from "react";

export default function WhySection() {
  return (
    <section id="why-axis-ai" className="why-section py-5">
      <div className="container py-4">
        <div className="row align-items-center g-5">
          <div className="col-lg-6">
            <span className="section-badge dark-badge">Why Axis AI</span>

            <h2 className="section-title text-white mt-3">
              Built to solve real placement preparation problems
            </h2>

            <p className="why-text mt-4">
              Instead of using separate tools for resume feedback, roadmap planning,
              interview practice, and career guidance, Axis AI brings everything together
              in one structured platform.
            </p>
          </div>

          <div className="col-lg-6">
            <div className="why-list">
              <div className="why-item">One dashboard for roadmap, resume, interviews, and AI chat</div>
              <div className="why-item">Designed for students and job seekers</div>
              <div className="why-item">Structured reports instead of random AI answers</div>
              <div className="why-item">Premium workflow that feels like a real product</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}