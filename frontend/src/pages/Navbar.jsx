// import React from "react";
// import { Link } from "react-router-dom";

// export default function Navbar() {
//   return (
//     <header className="home-navbar">
//       <div className="container d-flex align-items-center justify-content-between py-3">

//         {/* ✅ FIXED BRAND CLICK */}
//         <span
//           className="brand text-decoration-none"
//           style={{ cursor: "pointer" }}
//           onClick={() =>
//             document.getElementById("home")?.scrollIntoView({ behavior: "smooth" })
//           }
//         >
//           Axis <span>AI</span>
//         </span>

//         <nav className="d-none d-md-flex align-items-center gap-4">
//           <a href="#features" className="nav-link-custom">Features</a>
//           <a href="#how-it-works" className="nav-link-custom">How it works</a>
//           <a href="#why-axis-ai" className="nav-link-custom">Why Axis AI</a>
//           <a href="#footer" className="nav-link-custom">Contact Us</a>
//         </nav>

//         <div className="d-flex align-items-center gap-2">
//           <Link to="/login" className="btn btn-outline-light rounded-4 px-4">
//             Login
//           </Link>
//           <Link to="/signup" className="btn btn-info rounded-4 px-4 fw-semibold text-dark">
//             Get Started
//           </Link>
//         </div>
//       </div>
//     </header>
//   );
// }

import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { Show, UserButton } from "@clerk/react";

export default function Navbar() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem("axis-header-theme");
    document.body.classList.remove("header-theme-dark");
  }, []);

  return (
    <header className="home-navbar w-full bg-white/80 shadow-sm backdrop-blur-md">
      <div className="navbar-shell flex w-full items-center justify-between px-10 py-4">
        <Link to="/#home" className="brand text-decoration-none">
          Axis <span>AI</span>
        </Link>

        <nav className="d-none d-md-flex align-items-center navbar-links">
          <a href="/#home" className="nav-link-custom">Home</a>
          <a href="/#features" className="nav-link-custom">Features</a>
          <a href="/#how-it-works" className="nav-link-custom">How it works</a>
          <a href="/#why-axis-ai" className="nav-link-custom">Why Axis AI</a>
          <a href="/#footer" className="nav-link-custom">Contact Us</a>
          <Link to="/dashboard" className="nav-link-custom">Dashboard</Link>
        </nav>

        <div className="d-flex align-items-center gap-2">
          <Show when="signed-out">
            <Link
              to="/login"
              className="flex h-11 items-center justify-center rounded-2xl bg-white px-5 text-sm font-bold text-pink-600 shadow-sm transition hover:shadow-md"
            >
              Login
            </Link>
            <Link
              to="/signup"
              className="flex h-11 items-center justify-center rounded-2xl bg-gradient-to-r from-pink-500 to-fuchsia-500 px-5 text-sm font-bold text-white shadow-sm transition hover:shadow-md"
            >
              Get Started
            </Link>
          </Show>

          <Show when="signed-in">
            <UserButton />
          </Show>
        </div>
      </div>
    </header>
  );
}
