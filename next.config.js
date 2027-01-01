/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "raw.githubusercontent.com" },
      { protocol: "https", hostname: "bigsquare.co.ke" },
      { protocol: "https", hostname: "afiaghana.com" },
      { protocol: "https", hostname: "stocked.sx" },
      { protocol: "https", hostname: "poundstretcher.co.uk" },
      { protocol: "https", hostname: "www.drinksghana.com" },
      { protocol: "https", hostname: "oss.tospinomall.com.gh" },
      { protocol: "https", hostname: "konzoom.shop" }
    ],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400
  }
};

module.exports = nextConfig;
