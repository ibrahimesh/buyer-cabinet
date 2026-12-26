import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Относительный путь: сборка работает и в корне домена, и в подпапке GitHub Pages.
  base: './',
  plugins: [react()],
  test: { environment: 'jsdom' },
})
