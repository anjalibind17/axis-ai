import React from "react";

export default function Steps() {
  const steps = [
    {
      title: "Create Your Account",
      desc: "Sign up in seconds and set up your personalized profile to start your placement preparation journey.",
    },
    {
      title: "Choose Your Path",
      desc: "Select from resume analysis, roadmap generation, mock interviews, or AI chat based on your current needs.",
    },
    {
      title: "Get AI Insights",
      desc: "Receive structured feedback, performance analysis, and actionable suggestions powered by intelligent AI models.",
    },
    {
      title: "Track & Improve",
      desc: "Continuously monitor your progress, refine your skills, and move closer to cracking your dream role.",
    },
  ];

  return (
    <section id="how-it-works" className="section-white py-5">
      <div className="container py-4">

        {/* 🔥 Section Heading */}
        <div className="text-center mb-5">
          <span className="section-badge">How it works</span>
          <h2 className="section-title mt-3">
            A simple, guided process to accelerate your placement success
          </h2>
          <p className="text-muted mt-3">
            Axis AI transforms your preparation into a structured journey with clear steps, actionable insights, and measurable growth.
          </p>
        </div>

        <div className="row g-4">
          {steps.map((step, index) => (
            <div className="col-md-6 col-xl-3" key={step.title}>
              <div className="step-card h-100">

                {/* 🔥 Step Number */}
                <div className="step-number">
                  {String(index + 1).padStart(2, "0")}
                </div>

                <h4 className="mt-3">{step.title}</h4>
                <p className="text-muted mt-2">{step.desc}</p>

                {/* 🔥 Optional small line for premium feel */}
                <div className="step-line"></div>

              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}