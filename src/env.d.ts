/// <reference types="astro/client" />

interface Window {
  /** Vercel Web Analytics' queue (src/layouts/Game.astro); only on the published site. */
  va?: (event: string, props?: Record<string, unknown>) => void;
}
