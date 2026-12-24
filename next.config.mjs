/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(process.env.NEXT_PUBLIC_REHEARSAL === "true" && { output: "standalone" }),
  images: {
    unoptimized: process.env.NEXT_PUBLIC_REHEARSAL === "true",
    domains: [
      "radiojar-lib.appspot.com",
      "api.radyoklasik.online",
      "cors-anywhere.herokuapp.com",
    ],
  },
};

export default nextConfig;
