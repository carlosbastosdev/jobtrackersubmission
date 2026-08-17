import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output — bonus Docker Compose target copies just
  // `.next/standalone` + `.next/static` into a slim runtime image instead
  // of shipping `node_modules` (see frontend/Dockerfile).
  output: "standalone",
};

export default nextConfig;
