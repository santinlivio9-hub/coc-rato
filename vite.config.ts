import { execSync } from 'node:child_process'
import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Sur GitHub Pages le jeu vit sous /<nom-du-depot>/ : le workflow fournit BASE_PATH. L'adresse est partagée avec Rato Track,
// donc tout ce qui se garde (base, cache, manifeste, clés) porte le préfixe « rato-fort » et le scope s'arrête à ce dossier.
const base = process.env.BASE_PATH ?? '/'

/** Version lisible : date et commit du code, jamais la date de construction. */
const [commit, date] = (() => { try { return execSync('git show -s --format=%H,%cI HEAD', { encoding: 'utf8' }).trim().split(',') as [string, string] } catch { return ['local', new Date().toISOString()] as const } })()
const version = `${new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).format(new Date(date)).replace(' à ', ', ')} · ${commit.slice(0, 7)}`
const versionLisible = (): Plugin => ({ name: 'version-lisible', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.txt', source: `${commit.slice(0, 7)}\n` }) } })

export default defineConfig({
  base,
  define: { __VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icones/apple-touch-icon.png', 'icones/favicon.png'],
      manifest: {
        id: `${base}?rato-fort`,
        name: 'Rato Fort',
        short_name: 'Rato Fort',
        description: 'Bâtis ta salle, repousse La Flemme, reprends les quartiers.',
        lang: 'fr',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'landscape',
        background_color: '#0e0a0d',
        theme_color: '#0e0a0d',
        icons: [
          { src: 'icones/icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icones/icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icones/icone-masque-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        cacheId: 'rato-fort',
        globPatterns: ['**/*.{js,css,html,png,webp,woff2,bin}'],
        maximumFileSizeToCacheInBytes: 5_000_000,
        cleanupOutdatedCaches: true,
      },
    }),
    versionLisible(),
  ],
  build: { target: 'es2022', chunkSizeWarningLimit: 1100 },
  test: { include: ['src/**/*.test.ts'], environment: 'node', testTimeout: 60_000 },
})
