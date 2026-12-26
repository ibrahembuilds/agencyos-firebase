-- Proves who can join a team, and what each role can do.
-- Run with `npm run test:db`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(56);

delete from auth.users;

create temporary table tokens (who text primary key, token text);
grant select, insert on tokens to authenticated, anon;

create function pg_temp.become(p_user text) returns void language sql as $$
  select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', p_user), true);
$$;
create function pg_temp.token(p_who text) returns text language sql as $$
  select token from tokens where who = p_who;
$$;

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-0000-0000-00000000000a', 'olivia@example.com', '{"full_name":"Olivia Owner"}');

select results_eq(
  'select name, email, role from public.members',
  $$values ('Olivia Owner', 'olivia@example.com', 'owner')$$,
  'the first account is the owner'
);

-- ---------------------------------------------------------------------------
-- Invitations
-- ---------------------------------------------------------------------------

set local role authenticated;
select pg_temp.become('00000000-0000-0000-0000-00000000000a');

insert into tokens values ('old link', public.create_invitation('mia@example.com', 'admin'));
insert into tokens values ('mia', public.create_invitation(' Mia@Example.com ', 'member'));
insert into tokens values ('adam', public.create_invitation('adam@example.com', 'admin'));
insert into tokens values ('late', public.create_invitation('late@example.com', 'member'));

select is((select count(*)::int from public.invitations), 3, 'inviting someone twice replaces the invitation');
select throws_ok('select token_hash from public.invitations', '42501', null, 'not even admins can read the secret');
select throws_ok($$select public.create_invitation('olivia@example.com', 'member')$$, '22023', 'That person is already on your team.', 'members cannot be invited again');
select throws_ok($$select public.create_invitation('x@example.com', 'owner')$$, '22023', 'Choose a role.', 'nobody can be invited as an owner');
select throws_ok($$select public.create_invitation('nonsense', 'member')$$, '22023', 'Please enter a valid email address.', 'an invitation needs an address');
select throws_ok(
  $$insert into public.invitations (email, role, token_hash) values ('x@example.com', 'admin', 'x')$$,
  '42501', null, 'invitations are only made through the function'
);

set local role anon;
select results_eq(
  $$select email from public.get_invitation(pg_temp.token('mia'))$$,
  $$values ('mia@example.com')$$,
  'the link shows who it is for'
);
select is_empty($$select * from public.get_invitation(pg_temp.token('old link'))$$, 'a replaced link stops working');
select is_empty($$select * from public.get_invitation('guess')$$, 'a guess shows nothing');
select throws_ok($$select public.create_invitation('x@example.com', 'admin')$$, '42501', null, 'visitors cannot invite');
select throws_ok($$select public.accept_invitation('guess')$$, '42501', null, 'visitors cannot accept without an account');

reset role;
update public.invitations set expires_at = now() - interval '1 minute' where email = 'late@example.com';

select throws_ok(
  $$insert into auth.users (id, email) values (gen_random_uuid(), 'mia@example.com')$$,
  '42501', null, 'knowing the address is not enough to join'
);
select throws_ok(
  $$insert into auth.users (id, email, raw_user_meta_data)
    values (gen_random_uuid(), 'thief@example.com', jsonb_build_object('invite_token', pg_temp.token('mia')))$$,
  '42501', null, 'a link does not work for another address'
);
select throws_ok(
  $$insert into auth.users (id, email, raw_user_meta_data)
    values (gen_random_uuid(), 'late@example.com', jsonb_build_object('invite_token', pg_temp.token('late')))$$,
  '42501', null, 'a link stops working after a week'
);
select lives_ok(
  $$insert into auth.users (id, email, raw_user_meta_data) values
    ('00000000-0000-0000-0000-00000000000b', 'mia@example.com', jsonb_build_object('full_name', 'Mia Member', 'role', 'owner', 'invite_token', pg_temp.token('mia'))),
    ('00000000-0000-0000-0000-00000000000c', 'adam@example.com', jsonb_build_object('full_name', 'Adam Admin', 'invite_token', pg_temp.token('adam')))$$,
  'invited people can join'
);
select results_eq(
  'select name, role from public.members order by name',
  $$values ('Adam Admin', 'admin'), ('Mia Member', 'member'), ('Olivia Owner', 'owner')$$,
  'everyone has the role they were invited with'
);
select is((select count(*)::int from public.profiles), 1, 'the agency still has one set of details');
select is((select count(*)::int from public.invitations where email <> 'late@example.com'), 0, 'an invitation works once');

-- ---------------------------------------------------------------------------
-- A member
-- ---------------------------------------------------------------------------

set local role authenticated;
select pg_temp.become('00000000-0000-0000-0000-00000000000a');
insert into public.clients (id, name, email) values ('10000000-0000-0000-0000-000000000001', 'Carla', 'carla@example.com');
insert into public.invoices (id, invoice_number, amount) values ('20000000-0000-0000-0000-000000000001', 'INV-1', 500);
insert into public.services (id, name) values ('30000000-0000-0000-0000-000000000001', 'Design');

select pg_temp.become('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.clients), 1, 'members see clients');
select is((select count(*)::int from public.members), 3, 'members see who is on the team');
select is_empty('select * from public.invoices', 'members do not see invoices');
select is_empty('select id from public.invitations', 'members do not see invitations');
select throws_ok($$insert into public.invoices (invoice_number, amount) values ('INV-2', 1)$$, '42501', null, 'members cannot add invoices');
select throws_ok($$insert into public.services (name) values ('X')$$, '42501', null, 'members cannot add services');
select throws_ok($$select public.create_invitation('x@example.com', 'admin')$$, '42501', 'Only admins can invite people.', 'members cannot invite');
select lives_ok(
  $$insert into public.projects (id, name) values ('40000000-0000-0000-0000-000000000001', 'Site')$$,
  'members can add projects'
);
select is(
  (select user_id from public.projects),
  '00000000-0000-0000-0000-00000000000a'::uuid,
  'what members add belongs to the agency'
);

-- Without permission these change nothing, so look at what is left.
delete from public.clients;
delete from public.projects;
update public.profiles set company_name = 'Hacked';
update public.services set name = 'Hacked';
update public.members set role = 'admin';
delete from public.members;
select is((select count(*)::int from public.clients), 1, 'members cannot delete clients');
select is((select count(*)::int from public.projects), 1, 'members cannot delete projects');
select isnt((select company_name from public.profiles), 'Hacked', 'members cannot change the agency');
select is((select name from public.services), 'Design', 'members cannot change services');
select is((select role from public.members where name = 'Mia Member'), 'member', 'members cannot promote themselves');
select is((select count(*)::int from public.members), 3, 'members cannot remove people');
select throws_ok(
  $$update public.members set name = 'Someone else'$$,
  '42501', null, 'names are only changed through the function'
);
select public.set_my_name('  Mia M. ');
select results_eq(
  'select name from public.members order by name',
  $$values ('Adam Admin'), ('Mia M.'), ('Olivia Owner')$$,
  'people can change their own name, and only that'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('brand-assets', 'logo.png')$$,
  '42501', null, 'members cannot replace the logo'
);

-- ---------------------------------------------------------------------------
-- Assigning, commenting, and who hears about it
-- ---------------------------------------------------------------------------

select lives_ok(
  $$insert into public.tasks (id, title, assigned_to)
    values ('50000000-0000-0000-0000-000000000001', 'Write texts', '00000000-0000-0000-0000-00000000000c')$$,
  'members can give a teammate a task'
);
insert into public.tasks (id, title, assigned_to)
values ('50000000-0000-0000-0000-000000000002', 'My own', '00000000-0000-0000-0000-00000000000b');
select throws_ok(
  $$insert into public.comments (task_id, author_id, body)
    values ('50000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'I agree')$$,
  '42501', null, 'nobody can comment in another name'
);
select throws_ok(
  $$insert into public.client_activity (client_id, created_by, activity_type, description)
    values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'call', 'X')$$,
  '42501', null, 'nobody can log a call in another name'
);
insert into public.comments (task_id, body) values ('50000000-0000-0000-0000-000000000001', 'Can you start today?');
select is_empty('select * from public.notifications', 'people do not hear about what they did themselves');

select pg_temp.become('00000000-0000-0000-0000-00000000000c');
select results_eq(
  'select title, message from public.notifications order by title',
  $$values ('Mia M. commented on Write texts', 'Can you start today?'), ('Mia M. gave you a task', 'Write texts')$$,
  'the teammate hears about the task and the comment'
);
insert into public.comments (task_id, body) values ('50000000-0000-0000-0000-000000000001', 'Yes');
delete from public.comments where body = 'Can you start today?';
select is((select count(*)::int from public.comments), 1, 'admins can delete a comment');

select pg_temp.become('00000000-0000-0000-0000-00000000000b');
delete from public.comments;
select is((select count(*)::int from public.comments), 1, 'members cannot delete someone else''s comment');
select throws_ok(
  $$insert into public.notifications (user_id, title, message) values ('00000000-0000-0000-0000-00000000000c', 'X', 'X')$$,
  '42501', null, 'nobody can write notifications by hand'
);

set local role anon;
select lives_ok($$select public.submit_lead(p_name => 'Lee', p_email => 'lee@example.com')$$, 'a visitor sends a lead');
reset role;
select is((select count(*)::int from public.notifications where title = 'New lead'), 3, 'everyone hears about a new lead');

-- ---------------------------------------------------------------------------
-- An admin
-- ---------------------------------------------------------------------------

set local role authenticated;
select pg_temp.become('00000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.invoices), 1, 'admins see invoices');
update public.members set role = 'member';
select is((select role from public.members where name = 'Olivia Owner'), 'owner', 'admins cannot demote the owner');
select pg_temp.become('00000000-0000-0000-0000-00000000000a');
update public.members set role = 'admin' where name = 'Adam Admin';
select pg_temp.become('00000000-0000-0000-0000-00000000000c');
select throws_ok($$update public.members set role = 'owner' where name = 'Mia M.'$$, '42501', null, 'admins cannot make another owner');
delete from public.members where name <> 'Adam Admin';
select results_eq(
  'select name from public.members order by name',
  $$values ('Adam Admin'), ('Olivia Owner')$$,
  'admins can remove people, but not the owner'
);

-- ---------------------------------------------------------------------------
-- Someone who was removed
-- ---------------------------------------------------------------------------

insert into tokens values ('mia again', public.create_invitation('mia@example.com', 'member'));
select pg_temp.become('00000000-0000-0000-0000-00000000000b');
select is_empty('select * from public.clients', 'someone who was removed sees nothing');
select throws_ok(
  $$insert into public.tasks (title) values ('X')$$, '42501', null, 'someone who was removed can add nothing'
);
select throws_ok($$select public.accept_invitation('guess')$$, '22023', null, 'a guess does not let them back in');
select lives_ok($$select public.accept_invitation(pg_temp.token('mia again'))$$, 'a new invitation does');
select is((select count(*)::int from public.clients), 1, 'and then they see clients again');

select * from finish();
rollback;
