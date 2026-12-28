import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// ONNX Runtime import động file .mjs trong public/. Dev server chặn kiểu import này (đuôi ?import)
// làm YOLO và ConvNeXt không chạy khi `npm run dev`; bỏ đuôi đó để file được phục vụ nguyên trạng.
const serveOrtRuntime: Plugin = {
  name: 'serve-ort-runtime',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url?.startsWith('/models/ort/')) req.url = req.url.split('?')[0]
      next()
    })
  },
}

export default defineConfig({
  plugins: [serveOrtRuntime, react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
})
