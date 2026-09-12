import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfjs-dist использует воркеры/динамические импорты — не бандлим его,
  // чтобы Next не спотыкался о worker.
  serverExternalPackages: ["pdfjs-dist"],
};

export default nextConfig;
