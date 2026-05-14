import React from "react";
import Navbar from "./Navbar";
import Hero from "./Hero";
import Features from "./Features";
import Steps from "./Steps";
import WhySection from "./WhySection";
import CTA from "./CTA";
import Footer from "./Footer";

export default function Home() {
  return (
    <div className="home-page">
      <Navbar />
      <Hero />
      <Features />
      <Steps />
      <WhySection />
      <CTA />
      <Footer />
    </div>
  );
}
