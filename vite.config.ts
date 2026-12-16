import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: { target: 'chrome90', outDir: 'web', emptyOutDir: true },
})
