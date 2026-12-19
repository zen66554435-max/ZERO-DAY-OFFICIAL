# Supabase setup — ZERO DAY

## 1. Create a Supabase project
Create a project in your own Supabase organization. Keep the database password and all service-role credentials private.

## 2. Apply the migration
Run the SQL file in migrations/202612190001_initial_schema.sql using the Supabase SQL Editor, or use the Supabase CLI migration workflow.

## 3. Create the first administrator safely
1. In Supabase Dashboard → Authentication → Users, create/invite the intended owner account. Do not enable public admin registration.
2. Copy that user's UUID from the Auth Users page.
3. Run this SQL in the SQL Editor, replacing the UUID with the verified Auth user UUID:

   insert into public.admin_roles(user_id, role)
   values ('00000000-0000-0000-0000-000000000000', 'owner');

4. Configure Authentication URL settings and disable public signups if the platform will use invite-only accounts.

## 4. Configure frontend environment
Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (or publishable key) in local .env.local and Cloudflare Pages environment variables. These are public client values protected by RLS. Never use the service-role key in the browser, repository, or Pages build variables.

## 5. Storage
The migration creates a public-read bucket named zero-day-public with a 5 MiB limit and JPEG/PNG/WebP allowlist. Only admin-role users may upload, update, or delete objects.

## Security boundary
The browser can submit a join request but cannot read, update, or delete application records. Admin data operations are restricted by database policies. Keep the Supabase project and Cloudflare deployment under the owner's control. Add edge rate limiting before opening the application form to high-volume public traffic.
