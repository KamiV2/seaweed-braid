import type { NextConfig } from "next";

// Production builds set NEXT_PUBLIC_BASE_PATH=/seaweed-braid for GitHub Pages.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const config: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
};

export default config;
