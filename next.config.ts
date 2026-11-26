import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdfkit", "unpdf", "exceljs", "mysql2"],
};

export default nextConfig;
