import path from "node:path"
import { fileURLToPath } from "node:url"

const projectRoot = path.dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  turbopack: {
    root: projectRoot,
  },
  async rewrites() {
    if (process.env.NODE_ENV !== "development") {
      return []
    }

    return [
      {
        source: "/v1/:path*",
        destination: "http://127.0.0.1:4001/v1/:path*",
      },
    ]
  },
}

export default nextConfig
