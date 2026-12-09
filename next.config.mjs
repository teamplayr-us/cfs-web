/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      {
        // College Coach Hub moved Dec 9, 2026; old links and emails still work.
        source: "/coaches",
        destination: "/colleges/hub",
        permanent: false,
      },
      {
        source: "/media",
        destination: "/film",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
