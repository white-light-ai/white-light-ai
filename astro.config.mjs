import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://whitelightai.vercel.app',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
})
