import type { NextConfig } from "next";
import path from "node:path";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  images: { unoptimized: true },
  outputFileTracingRoot: path.join(process.cwd(), "../.."),
  ...(isDev
    ? {
        async rewrites() {
          const backendUrl = process.env.BACKEND_URL ?? "http://localhost:3001";
          return [
            {
              source: "/api/:path*",
              destination: `${backendUrl}/api/:path*`,
            },
          ];
        },
      }
    : { output: "export" as const }),
};

export default nextConfig;
