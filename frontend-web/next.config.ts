import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
	images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pub-f2661f2b6f21477693c004842d187029.r2.dev',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.r2.dev', // Allow any R2 public URL
        pathname: '/**',
      },
    ],
  },
	eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },

};

export default nextConfig;
