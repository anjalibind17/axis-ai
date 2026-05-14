import React from "react";
import { Link } from "react-router-dom";

export default function Features() {
  const features = [
    {
      title: "AI Resume Analyzer",
      desc: "Get in-depth ATS evaluation, keyword optimization, and personalized feedback to enhance your resume for top-tier tech roles and improve shortlisting chances.",
      icon: "bi bi-file-earmark-text",
      href: "/resume",
    },
    {
      title: "Smart Roadmap Generator",
      desc: "Receive a personalized, structured learning roadmap tailored to your career goals, skill level, and industry demands with actionable milestones.",
      icon: "bi bi-map",
      href: "/roadmap",
    },
    {
      title: "AI Career Assistant",
      desc: "Interact with an intelligent AI assistant to get real-time career guidance, doubt resolution, and expert suggestions for interviews, skills, and growth.",
      icon: "bi bi-chat-dots",
      href: "/chat",
    },
    {
      title: "Mock Interview Simulator",
      desc: "Practice real-world interview scenarios with AI-driven mock interviews, detailed performance analysis, and improvement insights to boost confidence.",
      icon: "bi bi-mic",
      href: "/interview-preparation",
    },
  ];

  return (
    <section id="features" className="section-light py-5">
      <div className="container py-4">
        <div className="section-header mb-5">
          <h2 className="section-title">Everything you need to succeed</h2>
          
          <p className="section-subtitle text-muted">
            A complete AI-powered platform designed to help you learn, build, and crack top tech opportunities with confidence.
          </p>
        </div>

        <div className="row g-4">
          {features.map((item) => (
            <div className="col-md-6 col-xl-3" key={item.title}>
              <Link to={item.href} className="feature-card feature-card-link h-100">
                <div className="feature-icon">
                  <i className={item.icon}></i>
                </div>
                <h4>{item.title}</h4>
                <p>{item.desc}</p>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
