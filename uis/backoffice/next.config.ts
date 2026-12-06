import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: __dirname },
  async rewrites() {
    const apiOrigin = process.env.TRACKFLOW_API_INTERNAL_URL ?? "http://127.0.0.1:8000";

    return [
      {
        source: "/api/auth/:path*",
        destination: `${apiOrigin.replace(/\/$/, "")}/api/v1/auth/:path*`,
      },
      {
        source: "/api/users/:path*",
        destination: `${apiOrigin.replace(/\/$/, "")}/api/v1/users/:path*`,
      },
      {
        source: "/api/suppliers/:path*",
        destination: `${apiOrigin.replace(/\/$/, "")}/api/v1/suppliers/:path*`,
      },
      {
        source: "/api/incidents/:path*",
        destination: `${apiOrigin.replace(/\/$/, "")}/api/v1/incidents/:path*`,
      },
    ];
  },
};

export default nextConfig;
