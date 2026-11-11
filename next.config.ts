import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  devIndicators: false, // Keep the development badge off the exercise action buttons.
};

export default nextConfig;
