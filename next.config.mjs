/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      // we use this for development
      {
        protocol: "https",
        hostname: "placeholdpicsum.dev",
      },
    ],
  },
};

export default nextConfig;
