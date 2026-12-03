import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    // 默认只监听 IPv6 的 ::1，导致用 127.0.0.1 访问会被拒；host:true 同时监听 IPv4/IPv6
    host: true,
  },
})
