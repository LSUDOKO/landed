import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets the end-to-end suite run its own dev server (pointed at a local validator) beside a normal one.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
