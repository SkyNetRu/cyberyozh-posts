import type { NextConfig } from "next";

import { internalToPublic, publicToInternal } from "./src/lib/routes";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // Self-contained server bundle for a small Docker image.
  output: "standalone",
  poweredByHeader: false,
  typedRoutes: true,

  cacheComponents: true,
  partialPrefetching: true,

  // `/post-1` and `/post-1-comments` cannot be expressed as App Router folders.
  // See src/lib/routes.ts for the full explanation.
  async rewrites() {
    return publicToInternal;
  },
  async redirects() {
    return internalToPublic;
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },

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
