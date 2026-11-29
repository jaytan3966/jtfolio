import type { NextConfig } from "next";

/*
 * One config object. (Previously a `module.exports` above an empty
 * `export default` meant only the first one was ever used.)
 */
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "jtfolio-imgs.s3.amazonaws.com" },
      { protocol: "https", hostname: "t3.ftcdn.net" },
    ],
  },
  env: {
    // Baked in at build time; the live strip shows it as "deployed … ago".
    BUILD_TIME: new Date().toISOString(),
  },
};

export default nextConfig;
