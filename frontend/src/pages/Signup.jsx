import React from "react";
import { SignUp } from "@clerk/react";

export default function Signup() {
  return (
    <div className="d-flex justify-content-center align-items-center min-vh-100">
      <SignUp
        path="/signup"
        routing="path"
        signInUrl="/login"
        forceRedirectUrl="/dashboard"
      />
    </div>
  );
}