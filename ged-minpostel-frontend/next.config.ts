import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false, // ⚠️ requis : react-quill-new est incompatible avec le double-montage du Strict Mode (React 18+)

  // Headers de sécurité
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },

  async redirects() {
    return [
      {
        source: "/",
        destination: "/tableau-de-bord",
        permanent: false,
      },
    ];
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.minpostel.gov.cm",
      },
    ],
  },
};

export default nextConfig;
