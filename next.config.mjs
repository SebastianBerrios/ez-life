/** @type {import('next').NextConfig} */

function resolveOrigin(rawUrl) {
  if (!rawUrl) return '';
  try {
    return new URL(rawUrl).origin;
  } catch {
    return '';
  }
}

export function buildSecurityHeaders(env = process.env) {
  const isProd = env.NODE_ENV === 'production';
  const isHttpsSite = Boolean(env.VERCEL) || (env.NEXT_PUBLIC_SITE_URL || '').startsWith('https://');
  const supabaseOrigin = resolveOrigin(env.NEXT_PUBLIC_SUPABASE_URL);
  const supabaseWs = supabaseOrigin
    ? supabaseOrigin.replace(/^https:/, 'wss:').replace(/^http:/, 'ws:')
    : '';

  const connectSources = [
    "'self'",
    'data:',
    'https://*.supabase.co',
    'wss://*.supabase.co',
    'https://cdn.jsdelivr.net',
    supabaseOrigin,
    supabaseWs,
  ].filter(Boolean);

  const scriptSources = [
    "'self'",
    "'unsafe-inline'",
    "'wasm-unsafe-eval'",
    'https://cdn.jsdelivr.net',
    ...(!isProd ? ["'unsafe-eval'"] : []),
  ];

  const cspDirectives = [
    "default-src 'self'",
    `script-src ${scriptSources.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    `connect-src ${Array.from(new Set(connectSources)).join(' ')}`,
    "img-src 'self' data: blob: https://*.googleusercontent.com https://avatars.githubusercontent.com",
    "font-src 'self' data:",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isHttpsSite ? ['upgrade-insecure-requests'] : []),
  ];

  return [
    { key: 'Content-Security-Policy', value: cspDirectives.join('; ') },
    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), payment=(), microphone=(self)' },
  ];
}

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: buildSecurityHeaders(),
      },
    ];
  },
};

export default nextConfig;
