/** @type {import('next').NextConfig} */
const nextConfig = {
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
};

export default nextConfig;