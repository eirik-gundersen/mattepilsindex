import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { cloudflare } from '@cloudflare/vite-plugin'

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    devtools(),
    // Workers AI (Pilsbot) finnes bare hos Cloudflare. Lokalt er den av, så dev ikke krever innlogging eller bruker kvoten.
    // PILSBOT_DEV=1 bun run dev slår den på (krever `wrangler login`).
    cloudflare({ viteEnvironment: { name: 'ssr' }, remoteBindings: process.env.PILSBOT_DEV === '1' }),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
  ],
})

export default config
