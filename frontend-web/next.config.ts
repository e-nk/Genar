import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
	images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'storage.eskolhub.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.storage.eskolhub.com', // Allow any R2 public URL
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
