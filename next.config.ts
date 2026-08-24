import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  allowedDevOrigins: [
  "phrasing-grader-profane.ngrok-free.dev",
],
};

export default nextConfig;
