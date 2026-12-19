import { execSync } from 'node:child_process'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

function gitCommitShort(): string {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return 'unknown'
  }
}

/** Capacitor uses `--mode mobile` for `base` but should read API keys from production env. */
function mobileClientEnv(): Record<string, string> {
  const prod = loadEnv('production', process.cwd(), 'VITE_')
  const mobile = loadEnv('mobile', process.cwd(), 'VITE_')
  const out: Record<string, string> = { ...prod }
  for (const [key, value] of Object.entries(mobile)) {
    if (value) out[key] = value
  }
  for (const [key, value] of Object.entries(process.env)) {
    if (key.startsWith('VITE_') && value) out[key] = value
  }
  return out
}

/** Web (Vercel): absolute `/` so `/auth/callback` loads JS. Capacitor: relative `./`. */
export default defineConfig(({ mode }) => {
  const isMobile = mode === 'mobile'
  const mobileEnv = isMobile ? mobileClientEnv() : null
  if (isMobile && !mobileEnv?.VITE_API_URL) {
    console.warn(
      '[attivro] VITE_API_URL is empty for the mobile build. Add it to .env.production.local, then run npm run cap:sync.',
    )
  }

  const buildStamp = {
    'import.meta.env.VITE_GIT_COMMIT': JSON.stringify(gitCommitShort()),
    'import.meta.env.VITE_BUILD_TIME': JSON.stringify(new Date().toISOString()),
  }
  const mobileDefines = mobileEnv
    ? Object.fromEntries(
        Object.entries(mobileEnv).map(([key, value]) => [
          `import.meta.env.${key}`,
          JSON.stringify(value),
        ]),
      )
    : {}

  return {
  base: isMobile ? './' : '/',
  define: {
    ...buildStamp,
    ...mobileDefines,
  },
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('lucide-react')) return 'vendor-icons'
          if (id.includes('@supabase')) return 'vendor-supabase'
          if (id.includes('@tanstack')) return 'vendor-query'
          if (id.includes('react-dom') || /node_modules[/\\]react[/\\]/.test(id)) return 'vendor-react'
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.runtime.test.{ts,tsx}'],
  },
}})
