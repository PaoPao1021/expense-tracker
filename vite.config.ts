import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // 相对路径：构建产物可在任意静态托管（含子路径/GitHub Pages）甚至 file:// 直接打开
  base: './',
  plugins: [react(), tailwindcss()],
})
