import type { NextConfig } from 'next';

// GitHub Pages serves the site from /Ysmael-Tanyag-Portfolio, so the production
// build sets NEXT_PUBLIC_BASE_PATH to that (see .github/workflows/deploy.yml).
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

const nextConfig: NextConfig = {
    output: 'export',
    basePath,
    trailingSlash: true,
    images: { unoptimized: true },
};

export default nextConfig;
