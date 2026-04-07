import React from "react";
import { SignIn } from "@clerk/react";

export default function Login() {
  return (
    <div className="d-flex justify-content-center align-items-center min-vh-100">
      <SignIn
        path="/login"
        routing="path"
        signUpUrl="/signup"
        forceRedirectUrl="/dashboard"
      />
    </div>
  );
}