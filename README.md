# ZERO DAY — BEYOND THE CODE.

Official community platform for cybersecurity, ethical research, software engineering and open source.

## Stack
- React + TypeScript + Vite
- Tailwind CSS v4
- Supabase Auth, Postgres and Storage
- Cloudflare Pages compatible static build

## Local development
1. Install Node.js 22 or newer.
2. Run npm install.
3. Copy .env.example to .env.local and set the Supabase project URL and publishable/anon key.
4. Run npm run dev.

## Security
Never put a Supabase service-role key in browser code or commit secrets. Public application submission is intended to be insert-only through database RLS. Admin authorization must be enforced by database policies, not UI visibility. The admin account must be provisioned out-of-band; public admin registration is not implemented.

## Implementation status
Initial public experience, Supabase migration/RLS/storage policies, owner-restricted team management, admin CRUD for tools and projects, application review, settings, audit-log viewer, image signature checks, rate-limited public applications, Cloudflare security headers and Playwright route/mobile smoke tests are committed. Supabase provisioning, real database-policy verification, Cloudflare Pages connection and production deployment remain pending. Until Supabase is configured, the site intentionally shows connection states instead of fabricated records or statistics.

## Design
Original midnight-navy visual system, electric-blue/cyan accents, restrained technical geometry, Arabic-first RTL composition, responsive navigation and reduced-motion support. Design guidance read from https://github.com/Leonxlnx/taste-skill.
