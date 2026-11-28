import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { mockApiPlugin } from './mock/mockApiPlugin.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), mockApiPlugin()],
})
