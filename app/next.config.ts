import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.resolve(process.cwd(), ".."),
  outputFileTracingIncludes: { "/review": ["../laws/v1.txt"], "/trace": ["../laws/v1.txt"] },
};

export default nextConfig;
