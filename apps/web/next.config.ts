import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  transpilePackages: ['@do4you/scoring-engine'],
  outputFileTracingRoot: path.join(__dirname, '../..'),
};

export default nextConfig;
