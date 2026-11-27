import type { NextConfig } from 'next';
import path from 'node:path';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@siliconsafe/circuits'],
  outputFileTracingRoot: path.resolve(import.meta.dirname, '..'),
};

export default nextConfig;
