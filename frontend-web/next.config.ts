import type { NextConfig } from "next";

const nextConfig: NextConfig = {

	async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'https://e-skolhub-dev-production.up.railway.app/api/:path*',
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
