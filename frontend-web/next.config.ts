import type { NextConfig } from "next";

const nextConfig: NextConfig = {

	async rewrites() {
    return [
      {
        source: '/api/:path*/',  // Added trailing slash
        destination: 'https://e-skolhub-dev-production.up.railway.app/api/:path*/',
      },
      {
        source: '/api/:path*',  // Fallback without trailing slash
        destination: 'https://e-skolhub-dev-production.up.railway.app/api/:path*/',
      },
    ];
  },
  /* config options here */
	eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },

};

export default nextConfig;
