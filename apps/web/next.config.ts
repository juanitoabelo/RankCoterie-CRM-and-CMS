import type { NextConfig } from "next";

const securityHeaders = [
  // Clickjacking — admin/storefront must not be framed cross-origin.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  // Legacy cross-site redirects (PayPal/Square returns) must not downgrade.
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Defense-in-depth against XSS. `script-src`/`style-src` stay permissive
  // (`'unsafe-inline'`/`https:`) because the page builders and payment/analytics
  // embeds rely on inline and third-party assets. The high-value directives —
  // object-src, base-uri, frame-ancestors, default-src — are locked down.
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:",
      "style-src 'self' 'unsafe-inline' https:",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data: https:",
      "connect-src 'self' https: ws: wss:",
      "media-src 'self' data: blob: https:",
      "frame-src 'self' https:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self' https:",
      "frame-ancestors 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  // Legacy scheme is directory-style: /g/cat/region/ is canonical (matches the
  // proxy 301s and the legacy /g/ URLs; links and sitemap emit trailing slashes).
  trailingSlash: true,
  serverExternalPackages: ["@prisma/client", "exceljs"],
  // Keep the generator tag out of responses — saves bytes on every document.
  poweredByHeader: false,
  // Seed/media assets include SVGs; the optimizer rejects them by default.
  // The sandboxing CSP neutralizes any script inside served SVGs.
  images: {
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "rankcoterie.abelocreative.com",
        pathname: "/:path*",
      },
      {
        protocol: "https",
        hostname: "abelocreative.com",
        pathname: "/:path*",
      },
    ],
  },
  // Pre-existing type debt must not block production builds — CI enforces types
  // separately with `tsc --noEmit`. Revisit once the baseline errors are cleared.
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    // Bulk-import server actions receive the uploaded spreadsheet (limit 1 MB
    // by default) — a 1.5 MB .xlsx/.csv needs headroom.
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
  async headers() {
    const configuredHeaders = [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        // Public media (icons, images, fonts) — long cache, but revalidable so
        // a replaced favicon/logo still lands within a day.
        source: "/:file(.*\\.(?:ico|png|jpg|jpeg|gif|webp|avif|svg|woff|woff2|ttf|otf))",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
    ];

    if (process.env.NODE_ENV === "production") {
      configuredHeaders.push({
        // Fingerprinted production assets — never revalidate.
        source: "/_next/static/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      });
    }

    return configuredHeaders;
  },
};

export default nextConfig;
