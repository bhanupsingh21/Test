const path = require("node:path")

const rootDir = path.resolve(__dirname, "..")
const apiDir = path.join(rootDir, "api")

module.exports = {
  apps: [
    {
      name: "ray-dar-web",
      cwd: rootDir,
      script: "npm",
      args: "start",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
        NEXT_PUBLIC_API_BASE_URL: "/v1",
        NEXTAUTH_URL: process.env.NEXTAUTH_URL || process.env.NEXT_AUTH_URL,
        NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || process.env.NEXT_AUTH_SECRET,
        BACKEND_API_URL: process.env.BACKEND_API_URL || "http://127.0.0.1:4001/v1",
        BACKEND_AUTH_EXCHANGE_SECRET: process.env.BACKEND_AUTH_EXCHANGE_SECRET,
      },
    },
    {
      name: "ray-dar-api",
      cwd: apiDir,
      script: "node",
      args: "dist/src/server.js",
      env: {
        NODE_ENV: "production",
        PORT: 4001,
        AUTH_EXCHANGE_SECRET: process.env.AUTH_EXCHANGE_SECRET,
      },
    },
  ],
}