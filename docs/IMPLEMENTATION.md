# Implementation checklist

## Committed in the initial foundation
- React + TypeScript + Vite + Tailwind CSS v4 project.
- Arabic-first RTL document and responsive visual foundation.
- Home, About, Tools, Tool detail, Projects, Project detail, Team, Join, Contact, Admin Login, Admin route and 404 routes.
- Supabase client configuration through public environment variables.
- Public catalog reads with empty/error/loading states; no fake records or counts.
- Join form validation, UUID request receipt, database insert and prefilled WhatsApp handoff after successful insert.
- Supabase schema for members, tools, projects, project membership, join requests, admin roles, audit logs and settings.
- RLS policies separating public catalog reads, insert-only public applications and admin-only management.
- Storage bucket and admin-only write policies.
- Database audit triggers for administrative mutations.
- Cloudflare Pages SPA fallback, security headers, and deployment instructions.
- Playwright browser smoke tests for public routes, navigation, 404, and 360/375/390/430px horizontal-overflow checks.
- CI production build and npm audit; latest recorded audit run reported zero vulnerabilities.
- Taste Skill 2.6 design guidance read and applied to the initial visual direction.

## Remaining before launch
- Validate all admin CRUD workflows against a provisioned Supabase project, including image storage and application-to-member conversion.
- Add an edge rate-limited application endpoint and robust server-side validation.
- Finish tool/project detail presentation and category filtering/sorting.
- Add complete image upload UI, safe URL validation and image lifecycle controls.
- Extend automated tests to cover authenticated database workflows once a separate Supabase project is provisioned.
- Apply the migration to the owner's Supabase project and verify policies against real anonymous, member and owner sessions.
- Configure Cloudflare Pages project and verify a live deployment.
