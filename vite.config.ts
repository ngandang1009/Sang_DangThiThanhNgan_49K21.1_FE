// Cấu hình Vite – công cụ chạy web khi phát triển (npm run dev) và đóng gói (npm run build).
// https://vitejs.dev/config/
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  plugins: [
    react(), // Biên dịch JSX/TSX của React
    tailwindcss(), // Hỗ trợ Tailwind CSS (src/index.css có dòng @import "tailwindcss")
  ],
  resolve: {
    alias: {
      // Cho phép viết import "@/pages/AssetsPage" thay cho đường dẫn tương đối dài
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    port: Number(process.env.PORT) || 8443, // npm run dev → http://localhost:8443
  },
  preview: {
    port: 4173, // npm run preview → xem thử bản build ở http://localhost:4173
  },
});
