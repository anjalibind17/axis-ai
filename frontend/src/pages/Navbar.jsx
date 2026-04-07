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
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Show, UserButton } from "@clerk/react";

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem("axis-header-theme");
    document.body.classList.remove("header-theme-dark");
  }, []);

  const handleBrandClick = () => {
    if (location.pathname !== "/") {
      navigate("/");
      setTimeout(() => {
        document.getElementById("home")?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } else {
      document.getElementById("home")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <header className="home-navbar">
      <div className="container d-flex align-items-center justify-content-between navbar-shell">
        <span
          className="brand text-decoration-none"
          style={{ cursor: "pointer" }}
          onClick={handleBrandClick}
        >
          Axis <span>AI</span>
        </span>

        <nav className="d-none d-md-flex align-items-center navbar-links">
          
          <a href="/#features" className="nav-link-custom">Features</a>
          <a href="/#how-it-works" className="nav-link-custom">How it works</a>
          <a href="/#why-axis-ai" className="nav-link-custom">Why Axis AI</a>
          <a href="/#footer" className="nav-link-custom">Contact Us</a>
          <Link to="/dashboard" className="nav-link-custom">Dashboard</Link>
        </nav>

        <div className="d-flex align-items-center gap-2">
          <Show when="signed-out">
            <Link to="/login" className="btn btn-outline-light rounded-4 px-4">
              Login
            </Link>
            <Link
              to="/signup"
              className="btn btn-info rounded-4 px-4 fw-semibold text-dark"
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
