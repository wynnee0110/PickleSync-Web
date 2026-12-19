import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: '/courts',
        destination: '/book',
        permanent: false,
      },
      {
        source: '/courts/:path*',
        destination: '/book',
        permanent: false,
      },
    ];
  },
  async rewrites() {
    // Only proxy to an external FastAPI backend when BACKEND_API_URL is explicitly configured.
    // By default, Next.js serves the built-in App Router API handlers under app/api/v1/*.
    if (!process.env.BACKEND_API_URL) {
      return [];
    }
    return [
      {
        source: '/api/v1/:path*',
        destination: `${process.env.BACKEND_API_URL.replace(/\/+$/, '')}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
