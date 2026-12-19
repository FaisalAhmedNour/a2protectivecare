import type { NextConfig } from 'next';
import { DEVICE_SIZES, IMAGE_SIZES } from './src/lib/image-widths';
const nextConfig: NextConfig = {
  output: 'standalone',
  trailingSlash: true,
  experimental: {
    serverActions: { bodySizeLimit: '60mb' },
  },
  images: {
    loader: 'custom',
    loaderFile: './src/lib/image-loader.ts',
    deviceSizes: DEVICE_SIZES,
    imageSizes: IMAGE_SIZES,
  },
};
export default nextConfig;
