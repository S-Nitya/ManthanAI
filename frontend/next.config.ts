import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  ...(process.env.STATIC_EXPORT === "true"
    ? { output: "export" as const, trailingSlash: true }
    : {}),
};

export default config;
