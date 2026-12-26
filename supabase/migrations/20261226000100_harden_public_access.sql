-- Public access hardening.
--
-- Before this migration, anonymous visitors could read whole rows of clients,
-- projects and profiles (including private notes, budgets and the owner's login
-- email) and could list every file attached to a lead.
--
-- Afterwards the rule is simple: the `anon` role has no access to any table.
-- Public pages go through the small set of functions defined below, and each one
-- returns only the columns that are meant to be public.

-- ---------------------------------------------------------------------------
-- 1. Remove every anonymous table policy
-- ---------------------------------------------------------------------------

drop policy if exists "public reads owner profile" on public.profiles;
drop policy if exists "public reads portfolio clients" on public.clients;
drop policy if exists "public reads active services" on public.services;
drop policy if exists "public submits leads" on public.leads;
drop policy if exists "public links submitted lead services" on public.lead_services;
drop policy if exists "public reads portfolio projects" on public.projects;
drop policy if exists "public reads portfolio images" on public.project_images;
drop policy if exists "public reads active forms" on public.forms;
drop policy if exists "public records portfolio views" on public.portfolio_views;

drop function if exists public.is_installation_lead(uuid);

-- ---------------------------------------------------------------------------
-- 2. Explicit grants
--
-- Supabase is moving to opt-in Data API exposure, so do not rely on the
-- platform granting access to new tables automatically.
-- ---------------------------------------------------------------------------

revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant select on public.installation_settings, public.portfolio_views to authenticated;
grant select, insert, update, delete on
  public.profiles,
  public.clients,
  public.client_activity,
  public.services,
  public.leads,
  public.lead_services,
  public.projects,
  public.project_images,
  public.tasks,
  public.events,
  public.invoices,
  public.forms,
  public.templates,
  public.proposals,
  public.notifications
to authenticated;

-- Used by the row-level security policies and by the sign-in check.
grant execute on function public.is_installation_owner() to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Schema changes
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$');

-- Attachments are private now, so a lead stores the object path, not a URL.
alter table public.leads rename column attachment_url to attachment_path;
update public.leads
set attachment_path = regexp_replace(attachment_path, '^.*/lead-attachments/', '')
where attachment_path is not null;

-- The owner is the only account that can insert, so the database can fill this in.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'clients', 'client_activity', 'services', 'leads', 'projects', 'project_images',
    'tasks', 'events', 'invoices', 'forms', 'templates', 'proposals', 'notifications'
  ] loop
    execute format('alter table public.%I alter column user_id set default auth.uid()', table_name);
  end loop;
end;
$$;

-- Keep updated_at truthful. It was only ever set when a row was created.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'clients', 'services', 'leads', 'projects', 'tasks',
    'events', 'invoices', 'forms', 'templates'
  ] loop
    execute format(
      'create trigger set_updated_at before update on public.%I
       for each row execute function public.set_updated_at()',
      table_name
    );
  end loop;
end;
$$;

create index projects_client_id_idx on public.projects(client_id);
create index project_images_project_id_idx on public.project_images(project_id, display_order);
create index client_activity_client_id_idx on public.client_activity(client_id, created_at desc);
create index portfolio_views_project_id_idx on public.portfolio_views(project_id);

-- ---------------------------------------------------------------------------
-- 4. One owner per installation, enforced by the database
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.installation_settings (id, owner_id)
  values (true, new.id)
  on conflict (id) do nothing;

  if not found then
    raise exception 'This AgencyOS installation already has an owner.'
      using errcode = 'insufficient_privilege';
  end if;

  insert into public.profiles (id, full_name, email, company_email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), new.email, new.email)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- Creates the client and marks the lead as converted in one transaction, so a
-- failure or a double click cannot leave a half-converted or duplicate client.
-- Runs with the caller's permissions: row-level security still applies.
create function public.convert_lead_to_client(p_lead_id uuid)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_lead public.leads;
  v_client uuid;
begin
  select * into v_lead from public.leads where id = p_lead_id for update;

  if not found then
    raise exception 'This lead no longer exists.' using errcode = '22023';
  end if;
  if v_lead.status = 'converted' then
    raise exception 'This lead is already a client.' using errcode = '22023';
  end if;

  insert into public.clients (name, company, email, phone, notes)
  values (
    v_lead.name,
    coalesce(v_lead.company, ''),
    v_lead.email,
    v_lead.phone,
    concat_ws(E'\n\n', 'Converted from a lead.', v_lead.message)
  )
  returning id into v_client;

  update public.leads set status = 'converted' where id = p_lead_id;
  return v_client;
end;
$$;

revoke execute on function public.convert_lead_to_client(uuid) from public, anon;
grant execute on function public.convert_lead_to_client(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 5. The public API
-- ---------------------------------------------------------------------------

-- Whether the owner account exists yet. The sign-in page uses this to offer
-- first-time setup.
create function public.is_installation_claimed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.installation_settings where owner_id is not null);
$$;

-- Branding for the portfolio and the forms. Never add the login email here.
create function public.get_public_agency()
returns table (
  name text,
  description text,
  website text,
  logo_url text,
  primary_color text,
  currency text,
  portfolio_headline text,
  portfolio_subheadline text,
  portfolio_cta_text text,
  social_links jsonb,
  form_layout text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(nullif(p.company_name, ''), nullif(p.full_name, '')),
    p.company_description,
    p.company_website,
    p.logo_url,
    p.primary_color,
    p.currency,
    p.portfolio_headline,
    p.portfolio_subheadline,
    p.portfolio_cta_text,
    p.social_links,
    coalesce(p.lead_form_config ->> 'layout', 'default')
  from public.profiles p
  where p.id = public.installation_owner_id();
$$;

create function public.get_public_services()
returns table (id uuid, name text, description text, price_from numeric, price_to numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.name, s.description, s.price_from, s.price_to
  from public.services s
  where s.is_active and s.user_id = public.installation_owner_id()
  order by s.display_order, s.created_at;
$$;

-- Budget, dates, progress and the internal description stay private.
create function public.get_public_portfolio()
returns table (id uuid, name text, status text, description text, client_company text, images jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    p.name,
    p.status,
    p.portfolio_description,
    nullif(c.company, ''),
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object('id', i.id, 'url', i.image_url, 'caption', i.caption)
          order by i.display_order, i.created_at
        )
        from public.project_images i
        where i.project_id = p.id
      ),
      '[]'::jsonb
    )
  from public.projects p
  left join public.clients c on c.id = p.client_id
  where p.is_public and p.user_id = public.installation_owner_id()
  order by p.created_at desc;
$$;

create function public.get_public_form(p_form_id uuid)
returns table (id uuid, title text, description text, fields jsonb, submit_text text, success_message text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    f.id,
    f.title,
    f.description,
    f.fields,
    f.settings ->> 'submitButtonText',
    f.settings ->> 'successMessage'
  from public.forms f
  where f.id = p_form_id and f.is_active and f.user_id = public.installation_owner_id();
$$;

create function public.track_portfolio_view(p_project_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.portfolio_views (user_id, project_id)
  select p.user_id, p.id
  from public.projects p
  where p.id = p_project_id and p.is_public;
$$;

-- The only way for a visitor to create a lead. Validates on the server and saves
-- the lead and its services in one transaction.
create function public.submit_lead(
  p_name text,
  p_email text,
  p_phone text default null,
  p_company text default null,
  p_message text default null,
  p_budget_min numeric default null,
  p_budget_max numeric default null,
  p_deadline date default null,
  p_service_ids uuid[] default '{}',
  p_attachment_path text default null,
  p_custom_data jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := public.installation_owner_id();
  v_lead uuid;
begin
  p_name := btrim(coalesce(p_name, ''));
  p_email := lower(btrim(coalesce(p_email, '')));

  if v_owner is null then
    raise exception 'This form is not accepting submissions yet.' using errcode = '22023';
  end if;
  if length(p_name) not between 1 and 200 then
    raise exception 'Please enter your name.' using errcode = '22023';
  end if;
  if length(p_email) > 320 or p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Please enter a valid email address.' using errcode = '22023';
  end if;
  if length(p_phone) > 50 or length(p_company) > 200 or length(p_message) > 10000 then
    raise exception 'One of the answers is too long.' using errcode = '22023';
  end if;
  if p_budget_min < 0 or p_budget_max < 0 or p_budget_min > p_budget_max then
    raise exception 'Please check the budget range.' using errcode = '22023';
  end if;
  if jsonb_typeof(coalesce(p_custom_data, '{}'::jsonb)) <> 'object'
    or length(p_custom_data::text) > 20000 then
    raise exception 'The form answers are not valid.' using errcode = '22023';
  end if;
  if p_attachment_path is not null
    and p_attachment_path !~ '^incoming/[0-9a-f-]{36}\.[a-z0-9]{2,5}$' then
    raise exception 'The attachment is not valid.' using errcode = '22023';
  end if;

  insert into public.leads (
    user_id, name, email, phone, company, message,
    budget_min, budget_max, deadline, attachment_path, custom_data
  )
  values (
    v_owner,
    p_name,
    p_email,
    nullif(btrim(p_phone), ''),
    nullif(btrim(p_company), ''),
    nullif(btrim(p_message), ''),
    p_budget_min,
    p_budget_max,
    p_deadline,
    p_attachment_path,
    coalesce(p_custom_data, '{}'::jsonb)
  )
  returning id into v_lead;

  insert into public.lead_services (lead_id, service_id)
  select v_lead, s.id
  from public.services s
  where s.id = any (p_service_ids) and s.is_active and s.user_id = v_owner;
end;
$$;

do $$
declare
  signature text;
begin
  foreach signature in array array[
    'is_installation_claimed()',
    'get_public_agency()',
    'get_public_services()',
    'get_public_portfolio()',
    'get_public_form(uuid)',
    'track_portfolio_view(uuid)',
    'submit_lead(text, text, text, text, text, numeric, numeric, date, uuid[], text, jsonb)'
  ] loop
    execute format('revoke execute on function public.%s from public', signature);
    execute format('grant execute on function public.%s to anon, authenticated, service_role', signature);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Storage
-- ---------------------------------------------------------------------------

update storage.buckets
set
  public = false,
  allowed_mime_types = array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/zip',
    'application/x-zip-compressed',
    'image/png',
    'image/jpeg',
    'image/webp'
  ]
where id = 'lead-attachments';

drop policy if exists "public reads agency files" on storage.objects;
drop policy if exists "owner updates agency files" on storage.objects;
drop policy if exists "owner deletes agency files" on storage.objects;
drop policy if exists "public uploads lead attachments" on storage.objects;

-- Files in the public buckets are still served by URL. This policy is about
-- listing files and creating signed links, which only the owner may do.
create policy "owner reads agency files" on storage.objects
for select to authenticated
using (
  bucket_id in ('brand-assets', 'project-images', 'lead-attachments')
  and public.is_installation_owner()
);

create policy "owner updates agency files" on storage.objects
for update to authenticated
using (
  bucket_id in ('brand-assets', 'project-images', 'lead-attachments')
  and public.is_installation_owner()
)
with check (
  bucket_id in ('brand-assets', 'project-images', 'lead-attachments')
  and public.is_installation_owner()
);

create policy "owner deletes agency files" on storage.objects
for delete to authenticated
using (
  bucket_id in ('brand-assets', 'project-images', 'lead-attachments')
  and public.is_installation_owner()
);

-- Visitors can add a file under an unguessable name, and nothing else.
create policy "visitors upload lead attachments" on storage.objects
for insert to anon, authenticated
with check (
  bucket_id = 'lead-attachments'
  and name ~ '^incoming/[0-9a-f-]{36}\.(pdf|doc|docx|zip|png|jpg|jpeg|webp)$'
);
