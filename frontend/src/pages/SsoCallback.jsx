import React from "react";
import { AuthenticateWithRedirectCallback } from "@clerk/react";

export default function SsoCallback() {
  return <AuthenticateWithRedirectCallback />;
}