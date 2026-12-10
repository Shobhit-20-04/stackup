import type { NextConfig } from "next";

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://accounts.google.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com",
      "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com",
      "img-src 'self' data: https: blob:",
      "font-src 'self' data: https://cdn.jsdelivr.net https://cdnjs.cloudflare.com",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://ce.judge0.com https://api.anthropic.com https://accounts.google.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com",
      "worker-src 'self' blob: https://cdn.jsdelivr.net https://cdnjs.cloudflare.com",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self' https://accounts.google.com",
    ].join('; '),
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  {
    key: 'X-XSS-Protection',
    value: '1; mode=block',
  },
  {
    key: 'Cross-Origin-Opener-Policy',
    value: 'same-origin-allow-popups',
  },
  {
    key: 'Cross-Origin-Resource-Policy',
    value: 'same-origin',
  },
];

const nextConfig: NextConfig = {
  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  serverExternalPackages: ['pdf-parse', 'mammoth'],
  outputFileTracingIncludes: {
    '/api/**/*': ['./data/**/*'],
    '/dsa/**/*': ['./data/**/*'],
  },
  experimental: {
    agentUpgrade: 'security',
    optimizePackageImports: [
      'lucide-react',
      'recharts',
      'react-markdown',
      'remark-gfm',
      '@monaco-editor/react',
    ],
  },
  async redirects() {
    return [
      {
        source: '/topics',
        destination: '/core-cs',
        permanent: false,
      },
      {
        source: '/practice',
        destination: '/dsa',
        permanent: false,
      },
      {
        source: '/striver',
        destination: '/dsa?tab=striver',
        permanent: false,
      },
      {
        source: '/striver-sheet',
        destination: '/dsa?tab=striver',
        permanent: false,
      },
      {
        source: '/dsa/striver',
        destination: '/dsa?tab=striver',
        permanent: false,
      },
      {
        source: '/dashboard',
        destination: '/profile',
        permanent: false,
      },
      {
        source: '/career',
        destination: '/resume-checker',
        permanent: false,
      },
      {
        source: '/admin/login',
        destination: '/admin',
        permanent: true,
      },
      {
        source: '/admin-login',
        destination: '/admin',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/favicon.ico',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
