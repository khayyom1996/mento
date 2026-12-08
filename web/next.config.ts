import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfjs-dist и firebase-admin используют нативные/динамические модули — оставляем их внешними на сервере.
  serverExternalPackages: ["pdfjs-dist", "firebase-admin"],
};

export default nextConfig;
