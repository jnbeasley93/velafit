/* global process */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { execSync } from 'node:child_process'

// NOTE: vite-plugin-pwa was removed. It registered its own service worker
// (sw.js) at scope '/', which collided with OneSignal's push worker and made
// iOS requestPermission() hang. The app never used offline caching
// (globPatterns/runtimeCaching were empty), so dropping the PWA service worker
// removes no functionality. Installability is preserved via the static
// public/manifest.webmanifest linked in index.html, and OneSignal's worker at
// '/onesignal/' is now the ONLY service worker the app registers.

// Build version: the commit sha. Vercel exposes it as VERCEL_GIT_COMMIT_SHA;
// elsewhere fall back to git, then to a timestamp so a build is never unstamped.
function buildVersion() {
  if (process.env.VERCEL_GIT_COMMIT_SHA) return process.env.VERCEL_GIT_COMMIT_SHA
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return `build-${Date.now()}`
  }
}

// Publishes dist/version.json ({ "version": "<sha>" }). The running app fetches
// it to learn whether a newer deploy exists; vercel.json serves it with no-store.
function versionFile(version) {
  return {
    name: 'version-file',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) })
    },
  }
}

export default defineConfig(({ command }) => {
  // Dev server has no deploys to compare against, so it is stamped 'dev' and
  // the update check stays off.
  const version = command === 'build' ? buildVersion() : 'dev'
  return {
    server: { port: 5174 },
    define: { 'import.meta.env.VITE_APP_VERSION': JSON.stringify(version) },
    plugins: [react(), versionFile(version)],
  }
})
