import React, { useState } from "react";
import emailjs from "@emailjs/browser";

export default function Footer() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.message) {
      alert("Please fill all fields");
      return;
    }

    emailjs
      .send(
        "YOUR_SERVICE_ID",
        "YOUR_TEMPLATE_ID",
        {
          from_name: formData.name,
          from_email: formData.email,
          message: formData.message,
        },
        "YOUR_PUBLIC_KEY"
      )
      .then(() => {
        alert("Message sent successfully!");
        setFormData({ name: "", email: "", message: "" });
      })
      .catch(() => {
        alert("Failed to send message");
      });
  };

  return (
    <footer id="footer" className="home-footer">
      <div className="container py-5">
        <div className="row g-5 align-items-start">
          <div className="col-lg-7">
            <div className="row g-4">
              <div className="col-md-5">
                <h3 className="footer-brand">
                  Axis <span>AI</span>
                </h3>

                <p className="footer-text mt-3">
                  A premium AI-powered career preparation platform for roadmap planning,
                  resume analysis, career guidance, and mock interviews.
                </p>

                {/* ✅ EMAIL */}
                <p className="footer-text mt-2">
                  Email:{" "}
                  <a
                    href="mailto:anjalibind@example.com"
                    className="transition-colors duration-300 hover:text-pink-500"
                  >
                    abind0173@gmail.com
                  </a>
                </p>
              </div>

              <div className="col-md-3">
                <h5>Platform</h5>
                <ul className="footer-links">
                  <li><a href="/#home">Home</a></li>
                  <li><a href="/#features">Features</a></li>
                  <li><a href="/#how-it-works">How it works</a></li>
                  <li><a href="/#why-axis-ai">Why Axis AI</a></li>
                </ul>
              </div>

              {/* ✅ CLICKABLE MODULES */}
              <div className="col-md-4">
                <h5>Modules</h5>
                <ul className="footer-links">
                  <li><a href="/resume">Resume Analyzer</a></li>
                  <li><a href="/roadmap">Roadmap Generator</a></li>
                  <li><a href="/chat">Career Chat</a></li>
                  <li><a href="/interview">Mock Interview</a></li>
                </ul>
              </div>
            </div>
          </div>

          <div className="col-lg-5">
            <div className="footer-contact-card">
              <h4 className="footer-contact-title">Contact Us</h4>
              <p className="footer-contact-text">
                Have questions about Axis AI? Send us a message.
              </p>

              <form className="footer-contact-form" onSubmit={handleSubmit}>
                <div className="footer-contact-field">
                  <input
                    type="text"
                    name="name"
                    placeholder="Your Name"
                    value={formData.name}
                    onChange={handleChange}
                  />
                </div>

                <div className="footer-contact-field">
                  <input
                    type="email"
                    name="email"
                    placeholder="Your Email"
                    value={formData.email}
                    onChange={handleChange}
                  />
                </div>

                <div className="footer-contact-field">
                  <textarea
                    name="message"
                    rows="4"
                    placeholder="Your Message"
                    value={formData.message}
                    onChange={handleChange}
                  ></textarea>
                </div>

                <button type="submit" className="footer-contact-btn">
                  Submit Request
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* ✅ CENTER TEXT */}
         <div className="footer-bottom mt-5 pt-4 flex flex-col items-center leading-none">

          <span className="text-center mt-[2px]">
            Built by Anjali Bind ❤️
          </span>
          <span className="text-center">
            © 2026 Axis AI. All rights reserved.
          </span>
        </div>
      </div>
    </footer>
  );
}
