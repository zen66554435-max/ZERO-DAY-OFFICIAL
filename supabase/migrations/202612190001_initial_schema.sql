-- ZERO DAY initial schema. Apply with Supabase CLI or SQL editor.
create extension if not exists pgcrypto;

create table if not exists public.admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','administrator','editor')),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create or replace function private.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.admin_roles ar
    where ar.user_id = (select auth.uid())
  );
$function$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;

create or replace function private.is_owner()
returns boolean
language sql stable security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.admin_roles ar
    where ar.user_id = (select auth.uid()) and ar.role = 'owner'
  );
$function$;
revoke all on function private.is_owner() from public;
grant execute on function private.is_owner() to authenticated;

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (char_length(display_name) between 1 and 80),
  role text not null check (role in ('Founder','Administrator','Team Leader','Security Researcher','Developer','Member')),
  specialty text,
  bio text,
  avatar_url text,
  github_url text,
  website_url text,
  sort_order integer not null default 100,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tools (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null,
  category text not null check (category in ('Cybersecurity','Programming','Automation','AI','Web Development','Open Source')),
  developer text,
  version text,
  github_url text,
  demo_url text,
  status text not null default 'published' check (status in ('draft','published','maintenance','archived')),
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null,
  technologies text[] not null default '{}',
  github_url text,
  preview_url text,
  status text not null default 'research' check (status in ('active','completed','research','archived')),
  cover_url text,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  member_id uuid not null references public.team_members(id) on delete cascade,
  contribution text,
  created_at timestamptz not null default now(),
  primary key(project_id, member_id)
);

create table if not exists public.join_requests (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (char_length(display_name) between 1 and 60),
  age smallint check (age is null or age between 13 and 100),
  specialty text not null check (char_length(specialty) between 1 and 80),
  experience_level text not null check (experience_level in ('Beginner','Intermediate','Advanced','Expert')),
  skills text not null check (char_length(skills) between 1 and 1500),
  github_url text,
  portfolio_url text,
  motivation text not null check (char_length(motivation) between 1 and 2000),
  contact_method text not null check (char_length(contact_method) between 1 and 120),
  status text not null default 'pending' check (status in ('pending','under_review','accepted','rejected')),
  internal_notes text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_member_id uuid references public.team_members(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  action text not null,
  entity_table text not null,
  entity_id uuid,
  entity_key text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key check (key ~ '^[a-z][a-z0-9_]{1,60}$'),
  value jsonb not null default '{}'::jsonb,
  is_public boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

create index if not exists team_members_published_sort_idx on public.team_members(is_published, sort_order);
create index if not exists tools_status_updated_idx on public.tools(status, updated_at desc);
create index if not exists projects_published_date_idx on public.projects(is_published, published_at desc);
create index if not exists join_requests_status_created_idx on public.join_requests(status, created_at desc);
create index if not exists audit_logs_created_idx on public.admin_audit_logs(created_at desc);
create index if not exists project_members_member_idx on public.project_members(member_id);

alter table public.admin_roles enable row level security;
alter table public.team_members enable row level security;
alter table public.tools enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.join_requests enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.site_settings enable row level security;

create policy "owners manage admin roles" on public.admin_roles for all to authenticated using (private.is_owner()) with check (private.is_owner());
create policy "admins read own role" on public.admin_roles for select to authenticated using (user_id = (select auth.uid()));
create policy "public read published team" on public.team_members for select to anon, authenticated using (is_published or private.is_admin());
create policy "owner manages team roster" on public.team_members for all to authenticated using (private.is_owner()) with check (private.is_owner());
create policy "public read published tools" on public.tools for select to anon, authenticated using (status = 'published' or private.is_admin());
create policy "admins manage tools" on public.tools for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "public read published projects" on public.projects for select to anon, authenticated using (is_published or private.is_admin());
create policy "admins manage projects" on public.projects for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "public read project members" on public.project_members for select to anon, authenticated using (
  exists(select 1 from public.projects p where p.id = project_id and (p.is_published or private.is_admin()))
);
create policy "admins manage project members" on public.project_members for all to authenticated using (private.is_admin()) with check (private.is_admin());

-- Anonymous applicants may submit only; they cannot read or alter any application.
create policy "public submit join request" on public.join_requests for insert to anon, authenticated with check (
  status = 'pending' and internal_notes is null and reviewed_by is null and reviewed_at is null and created_member_id is null
);
create policy "admins read join requests" on public.join_requests for select to authenticated using (private.is_admin());
create policy "admins update join requests" on public.join_requests for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "admins delete join requests" on public.join_requests for delete to authenticated using (private.is_admin());

create policy "admins read audit logs" on public.admin_audit_logs for select to authenticated using (private.is_admin());
create policy "admins insert audit logs" on public.admin_audit_logs for insert to authenticated with check (private.is_admin() and actor_id = auth.uid());
create policy "public read public settings" on public.site_settings for select to anon, authenticated using (is_public or private.is_admin());
create policy "admins manage settings" on public.site_settings for all to authenticated using (private.is_admin()) with check (private.is_admin());

create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $function$
begin new.updated_at = now(); return new; end;
$function$;
create trigger team_members_updated_at before update on public.team_members for each row execute function private.set_updated_at();
create trigger tools_updated_at before update on public.tools for each row execute function private.set_updated_at();
create trigger projects_updated_at before update on public.projects for each row execute function private.set_updated_at();
grant execute on function private.set_updated_at() to authenticated;

create or replace function private.audit_admin_mutation()
returns trigger language plpgsql security definer
set search_path = ''
as $function$
declare row_id uuid; row_key text; action_name text; audit_details jsonb;
begin
  if tg_op = 'DELETE' then row_id := coalesce((to_jsonb(old)->>'id')::uuid,(to_jsonb(old)->>'user_id')::uuid); row_key := coalesce(to_jsonb(old)->>'key',to_jsonb(old)->>'project_id'); action_name := 'delete';
  elsif tg_op = 'INSERT' then row_id := coalesce((to_jsonb(new)->>'id')::uuid,(to_jsonb(new)->>'user_id')::uuid); row_key := coalesce(to_jsonb(new)->>'key',to_jsonb(new)->>'project_id'); action_name := 'create';
  else row_id := coalesce((to_jsonb(new)->>'id')::uuid,(to_jsonb(new)->>'user_id')::uuid); row_key := coalesce(to_jsonb(new)->>'key',to_jsonb(new)->>'project_id'); action_name := 'update'; end if;
  if tg_table_name = 'project_members' then
    if tg_op = 'DELETE' then row_key := (to_jsonb(old)->>'project_id') || ':' || (to_jsonb(old)->>'member_id');
    else row_key := (to_jsonb(new)->>'project_id') || ':' || (to_jsonb(new)->>'member_id'); end if;
  end if;
  audit_details := jsonb_build_object('source','database_trigger');
  if tg_op <> 'INSERT' then audit_details := audit_details || jsonb_build_object('old_status',to_jsonb(old)->>'status','old_role',to_jsonb(old)->>'role'); end if;
  if tg_op <> 'DELETE' then audit_details := audit_details || jsonb_build_object('new_status',to_jsonb(new)->>'status','new_role',to_jsonb(new)->>'role'); end if;
  insert into public.admin_audit_logs(actor_id, action, entity_table, entity_id, entity_key, details)
  values(auth.uid(), action_name, tg_table_name, row_id, row_key, audit_details);
  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$function$;
create trigger audit_team_members after insert or update or delete on public.team_members for each row execute function private.audit_admin_mutation();
create trigger audit_tools after insert or update or delete on public.tools for each row execute function private.audit_admin_mutation();
create trigger audit_projects after insert or update or delete on public.projects for each row execute function private.audit_admin_mutation();
create trigger audit_join_requests after update or delete on public.join_requests for each row execute function private.audit_admin_mutation();
create trigger audit_project_members after insert or update or delete on public.project_members for each row execute function private.audit_admin_mutation();
create trigger audit_admin_roles after insert or update or delete on public.admin_roles for each row execute function private.audit_admin_mutation();
create trigger audit_site_settings after insert or update or delete on public.site_settings for each row execute function private.audit_admin_mutation();

-- Per-IP submission throttling for public join requests (Data API request headers).
create table if not exists private.join_request_rate_limits (
  client_ip inet not null,
  created_at timestamptz not null default now()
);
revoke all on private.join_request_rate_limits from public, anon, authenticated;
create index if not exists join_request_rate_limits_ip_time_idx
  on private.join_request_rate_limits(client_ip, created_at desc);

create or replace function private.guard_join_request_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  request_headers json;
  v_client_ip inet;
  recent_count integer;
begin
  request_headers := nullif(current_setting('request.headers', true), '')::json;
  v_client_ip := nullif(
    split_part(
      coalesce(request_headers->>'cf-connecting-ip', request_headers->>'x-forwarded-for', ''),
      ',', 1
    ), ''
  )::inet;
  if v_client_ip is null then
    raise exception 'Unable to determine request origin';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_client_ip::text));
  delete from private.join_request_rate_limits
    where created_at < now() - interval '1 day';
  select count(*) into recent_count
    from private.join_request_rate_limits
    where client_ip = v_client_ip
      and created_at >= now() - interval '15 minutes';
  if recent_count >= 5 then
    raise exception 'Too many applications from this network. Try again later.';
  end if;
  insert into private.join_request_rate_limits(client_ip) values (v_client_ip);
  return new;
end;
$function$;
revoke all on function private.guard_join_request_rate_limit() from public, anon, authenticated;
create trigger limit_public_join_requests
  before insert on public.join_requests
  for each row execute function private.guard_join_request_rate_limit();

-- Storage bucket for public-facing team/tool/project media.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('zero-day-public','zero-day-public',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "public read ZERO DAY media" on storage.objects for select to anon, authenticated using (bucket_id = 'zero-day-public');
create policy "admins upload ZERO DAY media" on storage.objects for insert to authenticated with check (bucket_id = 'zero-day-public' and private.is_admin());
create policy "admins update ZERO DAY media" on storage.objects for update to authenticated using (bucket_id = 'zero-day-public' and private.is_admin()) with check (bucket_id = 'zero-day-public' and private.is_admin());
create policy "admins delete ZERO DAY media" on storage.objects for delete to authenticated using (bucket_id = 'zero-day-public' and private.is_admin());

-- IMPORTANT: create the first owner by inserting their auth.users UUID into admin_roles
-- from the Supabase SQL editor after creating that user privately. Never expose service-role credentials.
