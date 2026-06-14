import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  transpilePackages: ['socket.io-client'],
  allowedDevOrigins: ['http://21.0.3.171:3000', 'http://localhost:3000', 'http://127.0.0.1:3000'],
};

export default nextConfig;
