const { publicBuildInfo } = require('./scripts/public-build-info.cjs');
/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.ALVEO_ISOLATED_BUILD === '1' ? '.next-spatial-validation' : '.next',
  typescript: { tsconfigPath: process.env.ALVEO_ISOLATED_BUILD === '1' ? 'tsconfig.validation.json' : 'tsconfig.json' },
  env: publicBuildInfo(process.env, require('./package.json').version),
  allowedDevOrigins: ['127.0.0.1'],
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com' }],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // CSP is intentionally permissive for now because the app uses
          // inline styles and SVG data URIs. Tighten in IMP-0891.
          { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://images.unsplash.com; connect-src 'self' https://api.openai.com; frame-ancestors 'none'; base-uri 'self';" },
        ],
      },
    ];
  },
}

module.exports = nextConfig
