
import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Development only: lets the app work at 127.0.0.1 and from phones on the
  // same Wi-Fi. Without this, pages load but their buttons do not respond.
  allowedDevOrigins: ["127.0.0.1", "192.168.*.*", "10.*.*.*"],
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
