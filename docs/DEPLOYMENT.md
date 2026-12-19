# Deployment

## Cloudflare Pages
- Framework preset: Vite
- Build command: npm run build
- Build output directory: dist
- Node compatibility: use Node.js 22+
- Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY as Pages environment variables.
- The _redirects file provides SPA fallback for deep links.

## Before production
- Apply the Supabase migration.
- Create the owner account and assign the owner role using the Supabase SQL Editor.
- Configure Auth redirect URLs for the production domain.
- Verify anonymous join request insertion and confirm anonymous SELECT/UPDATE/DELETE are denied by RLS.
- Verify a non-admin authenticated user cannot access admin tables.
- Configure rate limiting at the edge for public submissions.
- Use HTTPS and review CSP/security headers for the chosen domain.
- Test mobile widths 360, 375, 390 and 430 CSS pixels.
