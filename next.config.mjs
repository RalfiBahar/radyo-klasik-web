// Keep this branch's protected Vercel preview independent of the legacy
// project's shared public settings. Local builds and production stay separate.
const parallel = process.env.VERCEL_ENV === "preview" &&
  process.env.VERCEL_GIT_COMMIT_REF === "feature/self-hosted-streaming";

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(parallel && {
    env: {
      NEXT_PUBLIC_PARALLEL: "true",
      NEXT_PUBLIC_API_URL: "https://api-next.radyoklasik.online",
      NEXT_PUBLIC_STREAM_URL: "https://stream.radyoklasik.online/stream",
    },
  }),
  ...(process.env.NEXT_PUBLIC_REHEARSAL === "true" && { output: "standalone" }),
  images: {
    unoptimized: process.env.NEXT_PUBLIC_REHEARSAL === "true",
    domains: [
      "radiojar-lib.appspot.com",
      "api.radyoklasik.online",
      "api-next.radyoklasik.online",
      "cors-anywhere.herokuapp.com",
    ],
  },
};

export default nextConfig;
