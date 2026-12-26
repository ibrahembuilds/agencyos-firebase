-- Teams.
--
-- Until now an installation had one account. From here on the owner can invite
-- other people, who each sign in with an account of their own.
--
--   owner   everything. One per installation, and nobody can remove them.
--   admin   everything too, except changing or removing the owner.
--   member  leads, clients, proposals, projects, tasks and the calendar. No
--           invoices, no changes to settings, and no deleting of clients, leads,
--           projects or proposals.
--
-- All data still belongs to the installation: user_id is always the owner's id.

-- ---------------------------------------------------------------------------
-- 1. Members and invitations
-- ---------------------------------------------------------------------------

create table public.members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '' check (length(name) <= 100),
  email text not null,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now()
);
create unique index members_one_owner_idx on public.members (role) where role = 'owner';

insert into public.members (user_id, name, email, role)
select u.id, left(coalesce(p.full_name, ''), 100), u.email, 'owner'
from public.installation_settings i
join auth.users u on u.id = i.owner_id
left join public.profiles p on p.id = u.id;

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  role text not null check (role in ('admin', 'member')),
  -- Only the hash. The link itself is shown once, to the person who creates it.
  token_hash text not null unique,
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now()
);

create function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.members where user_id = auth.uid());
$$;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.members where user_id = auth.uid() and role in ('owner', 'admin')
  );
$$;

create function public.hash_invite_token(p_token text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
$$;

-- Returns the secret for the link. Inviting the same address again replaces the
-- earlier link.
create function public.create_invitation(p_email text, p_role text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not public.is_admin() then
    raise exception 'Only admins can invite people.' using errcode = '42501';
  end if;
  if length(v_email) > 320 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Please enter a valid email address.' using errcode = '22023';
  end if;
  if p_role is null or p_role not in ('admin', 'member') then
    raise exception 'Choose a role.' using errcode = '22023';
  end if;
  if exists (select 1 from public.members where lower(email) = v_email) then
    raise exception 'That person is already on your team.' using errcode = '22023';
  end if;

  insert into public.invitations (email, role, token_hash)
  values (v_email, p_role, public.hash_invite_token(v_token))
  on conflict (email) do update
  set role = excluded.role,
      token_hash = excluded.token_hash,
      expires_at = excluded.expires_at,
      created_at = excluded.created_at;

  return v_token;
end;
$$;

-- What the person who opens the link sees before they join.
create function public.get_invitation(p_token text)
returns table (email text, agency text)
language sql
stable
security definer
set search_path = ''
as $$
  select i.email, (select a.name from public.get_public_agency() a)
  from public.invitations i
  where i.token_hash = public.hash_invite_token(p_token) and i.expires_at > now();
$$;

-- The first account owns the installation. Everyone after that needs an invitation,
-- made out to their own address.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 100);
  v_role text;
begin
  insert into public.installation_settings (id, owner_id)
  values (true, new.id)
  on conflict (id) do nothing;

  if found then
    insert into public.profiles (id, full_name, email, company_email)
    values (new.id, v_name, new.email, new.email)
    on conflict (id) do nothing;
    insert into public.members (user_id, name, email, role)
    values (new.id, v_name, new.email, 'owner');
    return new;
  end if;

  delete from public.invitations
  where email = lower(new.email)
    and token_hash = public.hash_invite_token(new.raw_user_meta_data ->> 'invite_token')
    and expires_at > now()
  returning role into v_role;

  if v_role is null then
    raise exception 'You need an invitation to join this AgencyOS.'
      using errcode = 'insufficient_privilege';
  end if;

  insert into public.members (user_id, name, email, role)
  values (new.id, v_name, new.email, v_role);
  return new;
end;
$$;

-- For someone who was on the team before, and so already has an account.
create function public.accept_invitation(p_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user auth.users;
  v_role text;
begin
  select * into v_user from auth.users where id = auth.uid();

  delete from public.invitations
  where email = lower(v_user.email)
    and token_hash = public.hash_invite_token(p_token)
    and expires_at > now()
  returning role into v_role;

  if v_role is null then
    raise exception 'This invitation is for someone else, or no longer works.'
      using errcode = '22023';
  end if;

  insert into public.members (user_id, name, email, role)
  values (
    v_user.id,
    left(btrim(coalesce(v_user.raw_user_meta_data ->> 'full_name', '')), 100),
    v_user.email,
    v_role
  );
end;
$$;

-- People may change their own name, but not their own role.
create function public.set_my_name(p_name text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.members set name = btrim(p_name) where user_id = auth.uid();
$$;

-- ---------------------------------------------------------------------------
-- 2. Working together
-- ---------------------------------------------------------------------------

alter table public.tasks
  add column assigned_to uuid references public.members(user_id) on delete set null;
create index tasks_assigned_to_idx on public.tasks (assigned_to);

-- Who logged it. Null for entries from before there were teams.
alter table public.client_activity
  add column created_by uuid references auth.users(id) on delete set null;
alter table public.client_activity alter column created_by set default auth.uid();
create index client_activity_created_by_idx on public.client_activity (created_by);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references public.tasks(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  author_id uuid default auth.uid() references auth.users(id) on delete set null,
  body text not null check (length(btrim(body)) between 1 and 5000),
  created_at timestamptz not null default now(),
  check (num_nonnulls(task_id, project_id) = 1)
);
create index comments_task_id_idx on public.comments (task_id, created_at);
create index comments_project_id_idx on public.comments (project_id, created_at);
create index comments_author_id_idx on public.comments (author_id);

create function public.my_name()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select coalesce(nullif(name, ''), email) from public.members where user_id = auth.uid()),
    'Someone'
  );
$$;

create function public.notify_task_assigned()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.assigned_to is null
    or new.assigned_to is not distinct from auth.uid()
    or (tg_op = 'UPDATE' and new.assigned_to is not distinct from old.assigned_to) then
    return new;
  end if;
  insert into public.notifications (user_id, title, message, type, link)
  values (
    new.assigned_to,
    public.my_name() || ' gave you a task',
    new.title,
    'task',
    '/tasks?task=' || new.id
  );
  return new;
end;
$$;

create trigger on_task_assigned
after insert or update of assigned_to on public.tasks
for each row execute function public.notify_task_assigned();

-- Tells the person the task is assigned to, and everyone who took part before.
create function public.notify_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_subject text;
  v_assignee uuid;
begin
  if new.task_id is not null then
    select title, assigned_to into v_subject, v_assignee
    from public.tasks where id = new.task_id;
  else
    select name into v_subject from public.projects where id = new.project_id;
  end if;

  insert into public.notifications (user_id, title, message, type, link)
  select
    m.user_id,
    public.my_name() || ' commented on ' || v_subject,
    left(new.body, 200),
    'comment',
    case
      when new.task_id is not null then '/tasks?task=' || new.task_id
      else '/projects/' || new.project_id
    end
  from public.members m
  where m.user_id is distinct from new.author_id
    and (
      m.user_id = v_assignee
      or exists (
        select 1 from public.comments c
        where c.author_id = m.user_id
          and (c.task_id = new.task_id or c.project_id = new.project_id)
      )
    );
  return new;
end;
$$;

create trigger on_comment_created
after insert on public.comments
for each row execute function public.notify_comment();

create or replace function public.notify_new_lead()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (user_id, title, message, type, link)
  select
    m.user_id,
    'New lead',
    new.name || coalesce(' from ' || nullif(new.company, ''), '') || ' got in touch.',
    'lead',
    '/leads'
  from public.members m;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Who may do what
-- ---------------------------------------------------------------------------

do $$
declare
  p record;
  t text;
  belongs constant text := 'user_id = (select public.installation_owner_id())';
begin
  -- Start clean: every rule for signed-in people so far was about the owner.
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public' and tablename <> 'installation_settings'
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;

  -- Rows belong to the installation, whoever on the team adds them.
  foreach t in array array[
    'clients', 'client_activity', 'services', 'leads', 'projects', 'project_images',
    'tasks', 'events', 'invoices', 'forms', 'templates', 'proposals'
  ] loop
    execute format(
      'alter table public.%I alter column user_id set default public.installation_owner_id()', t
    );
  end loop;

  -- The daily work: the whole team.
  foreach t in array array[
    'clients', 'leads', 'projects', 'project_images', 'tasks', 'events', 'proposals'
  ] loop
    execute format('create policy "team reads" on public.%I for select to authenticated using ((select public.is_member()))', t);
    execute format('create policy "team adds" on public.%I for insert to authenticated with check ((select public.is_member()) and %s)', t, belongs);
    execute format('create policy "team changes" on public.%I for update to authenticated using ((select public.is_member())) with check ((select public.is_member()) and %s)', t, belongs);
  end loop;
  foreach t in array array['project_images', 'tasks', 'events'] loop
    execute format('create policy "team deletes" on public.%I for delete to authenticated using ((select public.is_member()))', t);
  end loop;
  foreach t in array array['clients', 'leads', 'projects', 'proposals'] loop
    execute format('create policy "admins delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;

  -- What the agency offers and sends: the team uses it, admins change it.
  foreach t in array array['services', 'forms', 'templates'] loop
    execute format('create policy "team reads" on public.%I for select to authenticated using ((select public.is_member()))', t);
    execute format('create policy "admins add" on public.%I for insert to authenticated with check ((select public.is_admin()) and %s)', t, belongs);
    execute format('create policy "admins change" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()) and %s)', t, belongs);
    execute format('create policy "admins delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;

  -- Money: admins.
  execute format('create policy "admins manage" on public.invoices for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()) and %s)', belongs);
end;
$$;

create policy "team manages" on public.lead_services for all to authenticated
  using ((select public.is_member())) with check ((select public.is_member()));

create policy "team reads" on public.portfolio_views for select to authenticated
  using ((select public.is_member()));

-- The agency's details are the owner's row. Accounts from before older installations
-- were locked down may have left others behind.
create policy "team reads" on public.profiles for select to authenticated
  using ((select public.is_member()) and id = (select public.installation_owner_id()));
create policy "admins change" on public.profiles for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()) and id = (select public.installation_owner_id()));

-- Nobody can log a call or write a comment in someone else's name.
create policy "team reads" on public.client_activity for select to authenticated
  using ((select public.is_member()));
create policy "team adds" on public.client_activity for insert to authenticated
  with check (
    (select public.is_member())
    and user_id = (select public.installation_owner_id())
    and created_by = (select auth.uid())
  );
create policy "own or admin deletes" on public.client_activity for delete to authenticated
  using ((select public.is_admin()) or ((select public.is_member()) and created_by = (select auth.uid())));

alter table public.comments enable row level security;
create policy "team reads" on public.comments for select to authenticated
  using ((select public.is_member()));
create policy "team adds" on public.comments for insert to authenticated
  with check ((select public.is_member()) and author_id = (select auth.uid()));
create policy "own or admin deletes" on public.comments for delete to authenticated
  using ((select public.is_admin()) or ((select public.is_member()) and author_id = (select auth.uid())));

create policy "own notifications" on public.notifications for select to authenticated
  using ((select public.is_member()) and user_id = (select auth.uid()));
create policy "change own notifications" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "delete own notifications" on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));

alter table public.members enable row level security;
create policy "team reads" on public.members for select to authenticated
  using ((select public.is_member()));
create policy "admins change others" on public.members for update to authenticated
  using ((select public.is_admin()) and role <> 'owner')
  with check ((select public.is_admin()) and role <> 'owner');
create policy "admins remove others" on public.members for delete to authenticated
  using ((select public.is_admin()) and role <> 'owner');

alter table public.invitations enable row level security;
create policy "admins read" on public.invitations for select to authenticated
  using ((select public.is_admin()));
create policy "admins withdraw" on public.invitations for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- 4. Grants
-- ---------------------------------------------------------------------------

grant all on public.members, public.invitations, public.comments to service_role;
revoke all on public.members, public.invitations, public.comments from anon, authenticated;
grant select, insert, delete on public.comments to authenticated;
grant select, delete on public.members to authenticated;
grant update (role) on public.members to authenticated;
-- Everything but the hash.
grant select (id, email, role, expires_at, created_at), delete on public.invitations to authenticated;

revoke insert, delete on public.profiles from authenticated;
revoke insert, update on public.notifications from authenticated;
grant update (read) on public.notifications to authenticated;
revoke update on public.client_activity from authenticated;

do $$
declare
  f text;
begin
  foreach f in array array[
    'is_member()', 'is_admin()', 'hash_invite_token(text)', 'create_invitation(text, text)',
    'get_invitation(text)', 'accept_invitation(text)', 'set_my_name(text)', 'my_name()',
    'notify_task_assigned()', 'notify_comment()', 'notify_new_lead()', 'handle_new_user()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end;
$$;
grant execute on function
  public.is_member(),
  public.is_admin(),
  public.installation_owner_id(),
  public.create_invitation(text, text),
  public.accept_invitation(text),
  public.set_my_name(text)
to authenticated;
grant execute on function public.get_invitation(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Files
-- ---------------------------------------------------------------------------

drop policy if exists "owner reads agency files" on storage.objects;
drop policy if exists "owner uploads agency files" on storage.objects;
drop policy if exists "owner updates agency files" on storage.objects;
drop policy if exists "owner deletes agency files" on storage.objects;

create policy "team reads agency files" on storage.objects for select to authenticated
  using (
    bucket_id in ('brand-assets', 'project-images', 'lead-attachments')
    and (select public.is_member())
  );
create policy "team adds project images" on storage.objects for insert to authenticated
  with check (bucket_id = 'project-images' and (select public.is_member()));
create policy "team deletes project images" on storage.objects for delete to authenticated
  using (bucket_id = 'project-images' and (select public.is_member()));
create policy "admins add the logo" on storage.objects for insert to authenticated
  with check (bucket_id = 'brand-assets' and (select public.is_admin()));
create policy "admins delete agency files" on storage.objects for delete to authenticated
  using (bucket_id in ('brand-assets', 'lead-attachments') and (select public.is_admin()));

-- ---------------------------------------------------------------------------
-- 6. Live updates
-- ---------------------------------------------------------------------------

-- Tells open pages that something changed, so that they load it again. It never says
-- what: Supabase's own table subscriptions would let strangers learn when there is a
-- new invoice or lead, though not see it.
create function public.announce_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send('{}'::jsonb, 'changed', 'team', true);
  return null;
exception when others then
  -- Saving matters more than telling others about it.
  raise warning 'Live update not sent: %', sqlerrm;
  return null;
end;
$$;

revoke all on function public.announce_change() from public, anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
    'members', 'invitations', 'profiles', 'clients', 'client_activity', 'leads', 'projects',
    'project_images', 'tasks', 'comments', 'events', 'invoices', 'proposals', 'services',
    'forms', 'templates', 'notifications'
  ] loop
    execute format(
      'create trigger announce_change after insert or update or delete on public.%I '
      'for each statement execute function public.announce_change()', t
    );
  end loop;
end;
$$;

-- Listening is for the team. Without a policy for inserts, nobody can send.
create policy "The team hears about changes" on realtime.messages
  for select to authenticated
  using (
    (select realtime.topic()) = 'team'
    and extension = 'broadcast'
    and (select public.is_member())
  );
