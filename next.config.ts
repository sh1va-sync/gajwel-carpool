import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";

const localNetworkAddresses = Object.values(networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .filter((address) => address.family === "IPv4" && !address.internal)
  .map((address) => address.address);

const nextConfig: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: ["127.0.0.1", "[::1]", ...localNetworkAddresses],
};

export default nextConfig;
