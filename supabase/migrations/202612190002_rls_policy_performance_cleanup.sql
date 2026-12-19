drop policy if exists "owners manage admin roles" on public.admin_roles;
create policy "owners insert admin roles" on public.admin_roles for insert to authenticated with check (private.is_owner());
create policy "owners update admin roles" on public.admin_roles for update to authenticated using (private.is_owner()) with check (private.is_owner());
create policy "owners delete admin roles" on public.admin_roles for delete to authenticated using (private.is_owner());

drop policy if exists "owner manages team roster" on public.team_members;
create policy "owner inserts team roster" on public.team_members for insert to authenticated with check (private.is_owner());
create policy "owner updates team roster" on public.team_members for update to authenticated using (private.is_owner()) with check (private.is_owner());
create policy "owner deletes team roster" on public.team_members for delete to authenticated using (private.is_owner());

drop policy if exists "admins manage tools" on public.tools;
create policy "admins insert tools" on public.tools for insert to authenticated with check (private.is_admin());
create policy "admins update tools" on public.tools for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "admins delete tools" on public.tools for delete to authenticated using (private.is_admin());

drop policy if exists "admins manage projects" on public.projects;
create policy "admins insert projects" on public.projects for insert to authenticated with check (private.is_admin());
create policy "admins update projects" on public.projects for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "admins delete projects" on public.projects for delete to authenticated using (private.is_admin());

drop policy if exists "admins manage project members" on public.project_members;
create policy "admins insert project members" on public.project_members for insert to authenticated with check (private.is_admin());
create policy "admins update project members" on public.project_members for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "admins delete project members" on public.project_members for delete to authenticated using (private.is_admin());

drop policy if exists "admins manage settings" on public.site_settings;
create policy "admins insert settings" on public.site_settings for insert to authenticated with check (private.is_admin());
create policy "admins update settings" on public.site_settings for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "admins delete settings" on public.site_settings for delete to authenticated using (private.is_admin());

drop policy if exists "admins insert audit logs" on public.admin_audit_logs;
create policy "admins insert audit logs" on public.admin_audit_logs for insert to authenticated with check (private.is_admin() and actor_id = (select auth.uid()));

alter table private.join_request_rate_limits add column if not exists id bigint generated always as identity primary key;
create index if not exists admin_audit_logs_actor_id_idx on public.admin_audit_logs(actor_id);
create index if not exists admin_roles_created_by_idx on public.admin_roles(created_by);
create index if not exists join_requests_created_member_id_idx on public.join_requests(created_member_id);
create index if not exists join_requests_reviewed_by_idx on public.join_requests(reviewed_by);
create index if not exists site_settings_updated_by_idx on public.site_settings(updated_by);