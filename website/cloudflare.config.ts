// Worker config for yamblog.dev, read by @astrojs/cloudflare 15 and the `cf` CLI
// (replaces the Wrangler config that the v14 adapter generated at build time).
// The site is fully prerendered, so the Worker only serves static assets.
import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    // Must match the Cloudflare Worker that serves yamblog.dev.
    name: 'yamblog',
    compatibilityDate: '2026-12-01',
    observability: { enabled: true },
  },
});
