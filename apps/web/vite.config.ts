import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    // 開発サーバーでは、/api（WebSocket も含む）を Worker の開発サーバー（pnpm dev:worker）に中継する。
    // pnpm dev なら両方が同時に起動する
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8787",
        ws: true,
      },
    },
  },
});
