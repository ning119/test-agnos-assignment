/** @type {import('next').NextConfig} */
const nextConfig = {
  // เพิ่ม turbopack config เปล่า
  turbopack: {},
  
  // ทำให้ WebSocket ทำงานได้
  async rewrites() {
    return [
      {
        source: '/api/socket/:path*',
        destination: '/api/socket/:path*',
      },
    ];
  },
  
  // เพิ่ม webpack config เพื่อรองรับ WebSocket
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        'utf-8-validate': false,
        bufferutil: false,
      };
    }
    return config;
  },
  
  // ตั้งค่า headers สำหรับ API routes
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PUT,DELETE,OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;