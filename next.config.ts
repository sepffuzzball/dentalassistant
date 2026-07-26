/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  serverExternalPackages: ["@prisma/client", "bcryptjs", "@prisma/adapter-pg"],
};
export default config;
