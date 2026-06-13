/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Standalone output keeps the Docker image small and host-agnostic (portability requirement).
  output: "standalone",
};

export default nextConfig;
