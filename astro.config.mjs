import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://i-no-one.github.io',
  base: '/',
  output: 'static',
  prefetch: {
    prefetchAll: false,
    defaultStrategy: 'hover'
  },
  // GitHub Pages cannot send headers, so Astro emits this policy as a <meta> tag
  // and hashes every inline script it renders.
  security: {
    csp: {
      algorithm: 'SHA-384',
      directives: [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "form-action 'self'",
        "img-src 'self' data: blob: https:",
        "font-src 'self' data:",
        "connect-src 'self' https://api.github.com https://api.modrinth.com https://api.statbotics.io https://api.mcstatus.io https://raw.githubusercontent.com https://cdn.jsdelivr.net blob: data:",
        "worker-src 'self' blob:",
        "frame-src blob:",
        'upgrade-insecure-requests'
      ],
      scriptDirective: {
        resources: ["'self'", "'wasm-unsafe-eval'", 'https://cdnjs.cloudflare.com', 'https://cdn.jsdelivr.net']
      },
      // Tools render server colours and pasted HTML with inline styles.
      styleDirective: {
        resources: ["'self'", "'unsafe-inline'"]
      }
    }
  },
  vite: {
    build: {
      // Keep tool scripts as files: an inlined data: URL would need a looser script-src.
      assetsInlineLimit: (file) => (file.endsWith('.js') ? false : undefined)
    }
  },
  build: {
    format: 'file',
    inlineStylesheets: 'always'
  }
});
