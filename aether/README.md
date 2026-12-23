# AETHER — BY ZERO DAY

Premium bilingual AI workspace experience.

## Build

```bash
cd aether
npm install
npm run build
```

Cloudflare Pages is configured to build this directory with `npm run build` and publish `dist/`.

## Current integration state

The interface includes a live WebGL scene, bilingual presentation, motion-led capability storytelling, and an interactive console preview. The inference API is intentionally not simulated: configure a secure AETHER API endpoint before enabling real model responses. Never expose model provider secrets in Vite client environment variables.


Deployment target: https://aether-by-zero-day.pages.dev
