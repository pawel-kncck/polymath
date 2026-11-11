import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Local learning evidence must never be packaged into a deployable artifact.
  outputFileTracingExcludes: {
    "/*": ["./.local/**/*", "./output/**/*", "./sources/**/*"],
  },
  devIndicators: false, // Keep the development badge off the exercise action buttons.
};

export default nextConfig;
