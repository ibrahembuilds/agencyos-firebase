-- Proves what an anonymous visitor, the owner and a stranger can reach.
-- Run with `npm run test:db`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(55);

-- Start from an unclaimed installation, whatever the local database holds.
delete from auth.users;

-- ---------------------------------------------------------------------------
-- Claiming the installation
-- ---------------------------------------------------------------------------

select is(public.is_installation_claimed(), false, 'a new installation is unclaimed');

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-0000-0000-000000000001', 'owner-login@example.com', '{"full_name":"Olivia Owner"}');

select is(public.is_installation_claimed(), true, 'the first account claims it');
select is(
  (select owner_id from public.installation_settings),
  '00000000-0000-0000-0000-000000000001'::uuid,
  'the first account is the owner'
);
select throws_ok(
  $$insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000002', 'second@example.com')$$,
  '42501',
  'You need an invitation to join this AgencyOS.',
  'a second account is rejected by the database'
);

-- ---------------------------------------------------------------------------
-- The owner
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}';

update public.profiles
set company_name = 'North Studio', company_email = 'hello@example.com', company_phone = '555-0100';

select lives_ok(
  $$insert into public.clients (id, name, company, email, phone, notes)
    values ('10000000-0000-0000-0000-000000000001', 'Carla Client', 'Acme', 'carla@example.com', '555-0199', 'Pays late')$$,
  'the owner can add a client without sending a user id'
);
insert into public.projects (id, client_id, name, budget, description, portfolio_description, is_public)
values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Acme site', 9000, 'Internal: scope creep', 'A new website', true),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'Secret rebrand', 50000, 'Under NDA', null, false);
insert into public.services (id, name, is_active)
values
  ('30000000-0000-0000-0000-000000000001', 'Web design', true),
  ('30000000-0000-0000-0000-000000000002', 'Retired service', false);
insert into public.forms (id, title, is_active, settings)
values
  ('40000000-0000-0000-0000-000000000001', 'Open form', true, '{"submitButtonText":"Send"}'),
  ('40000000-0000-0000-0000-000000000002', 'Closed form', false, '{}');

update public.clients set updated_at = '2020-01-01' where true;
select ok(
  (select updated_at > '2024-01-01' from public.clients),
  'updated_at is maintained by the database'
);
select throws_ok(
  $$insert into public.clients (user_id, name, email) values ('00000000-0000-0000-0000-000000000002', 'X', 'x@example.com')$$,
  '42501', null,
  'the owner cannot create rows for another account'
);

-- ---------------------------------------------------------------------------
-- An anonymous visitor
-- ---------------------------------------------------------------------------

set local role anon;
set local request.jwt.claims to '{"role":"anon"}';

select throws_ok(format('select * from public.%I', t), '42501', null, format('anon cannot read %s', t))
from unnest(array[
  'installation_settings', 'members', 'invitations', 'comments', 'profiles', 'clients', 'client_activity', 'services', 'leads',
  'lead_services', 'projects', 'project_images', 'tasks', 'events', 'invoices', 'forms',
  'templates', 'proposals', 'notifications', 'portfolio_views'
]) as t;

select throws_ok(
  $$insert into public.leads (user_id, name, email) values ('00000000-0000-0000-0000-000000000001', 'X', 'x@example.com')$$,
  '42501', null,
  'anon cannot insert leads directly'
);
select throws_ok('select public.installation_owner_id()', '42501', null, 'anon cannot read the owner id');
select throws_ok(
  $$select public.convert_lead_to_client('10000000-0000-0000-0000-000000000001')$$,
  '42501', null,
  'anon cannot convert leads'
);

select is((select name from public.get_public_agency()), 'North Studio', 'visitors see the agency name');
select unalike(
  (select row_to_json(a)::text from public.get_public_agency() a),
  '%owner-login@example.com%',
  'visitors never see the login email'
);
select results_eq(
  'select name, description, client_company from public.get_public_portfolio()',
  $$values ('Acme site', 'A new website', 'Acme')$$,
  'the portfolio lists public projects only'
);
select unalike(
  (select json_agg(p)::text from public.get_public_portfolio() p),
  '%9000%',
  'the portfolio does not reveal budgets'
);
select unalike(
  (select json_agg(p)::text from public.get_public_portfolio() p),
  '%scope creep%',
  'the portfolio does not reveal internal notes'
);
select results_eq('select name from public.get_public_services()', $$values ('Web design')$$, 'only active services are listed');
select is(
  (select title from public.get_public_form('40000000-0000-0000-0000-000000000001')),
  'Open form',
  'an active form can be opened'
);
select is_empty(
  $$select * from public.get_public_form('40000000-0000-0000-0000-000000000002')$$,
  'an inactive form cannot be opened'
);

select lives_ok(
  $$select public.submit_lead(
      p_name => '  Lee Lead ', p_email => 'Lee@Example.com', p_company => 'Leeward',
      p_service_ids => array['30000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002']::uuid[],
      p_custom_data => '{"How did you hear about us?":"A friend"}'
  )$$,
  'a visitor can submit a lead'
);
select throws_ok(
  $$select public.submit_lead(p_name => ' ', p_email => 'a@example.com')$$,
  '22023', 'Please enter your name.', 'a lead needs a name'
);
select throws_ok(
  $$select public.submit_lead(p_name => 'A', p_email => 'not-an-email')$$,
  '22023', 'Please enter a valid email address.', 'a lead needs a valid email'
);
select throws_ok(
  $$select public.submit_lead(p_name => 'A', p_email => 'a@example.com', p_message => repeat('x', 10001))$$,
  '22023', 'One of the answers is too long.', 'oversized answers are rejected'
);
select throws_ok(
  $$select public.submit_lead(p_name => 'A', p_email => 'a@example.com', p_attachment_path => '../brand-assets/logo.png')$$,
  '22023', 'The attachment is not valid.', 'an attachment path cannot be forged'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('project-images', 'incoming/50000000-0000-0000-0000-000000000001.png')$$,
  '42501', null, 'anon cannot upload to the public buckets'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('lead-attachments', 'incoming/page.html')$$,
  '42501', null, 'anon cannot choose an attachment file name'
);
select lives_ok(
  $$insert into storage.objects (bucket_id, name) values ('lead-attachments', 'incoming/50000000-0000-0000-0000-000000000001.pdf')$$,
  'anon can upload an attachment under a random name'
);
select is_empty('select * from storage.objects', 'anon cannot list files');

select public.track_portfolio_view('20000000-0000-0000-0000-000000000001');
select public.track_portfolio_view('20000000-0000-0000-0000-000000000002');

-- ---------------------------------------------------------------------------
-- A signed-in account that is not on the team, such as someone who left
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated"}';

select is_empty('select * from public.clients', 'a stranger sees no clients');
select is_empty('select * from storage.objects', 'a stranger sees no files');

-- ---------------------------------------------------------------------------
-- The owner sees the result
-- ---------------------------------------------------------------------------

set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}';

select results_eq(
  'select name, email, company, status from public.leads',
  $$values ('Lee Lead', 'lee@example.com', 'Leeward', 'new')$$,
  'the lead is cleaned up and stored for the owner'
);
select is((select count(*)::int from public.lead_services), 1, 'only active services are linked to the lead');
select is((select count(*)::int from public.portfolio_views), 1, 'only views of public projects are counted');

select lives_ok('select public.convert_lead_to_client(id) from public.leads', 'the owner can convert a lead');
select results_eq(
  $$select c.name, c.company, l.status from public.clients c join public.leads l on l.email = c.email$$,
  $$values ('Lee Lead', 'Leeward', 'converted')$$,
  'converting creates the client and updates the lead'
);
select throws_ok(
  'select public.convert_lead_to_client(id) from public.leads',
  '22023', 'This lead is already a client.', 'a lead cannot be converted twice'
);

select * from finish();
rollback;
