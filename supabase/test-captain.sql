-- Turns an existing Supabase user into an approved, view-only captain for testing.
-- 1. Create the user first: Authentication > Users > Add user > Create new user,
--    tick "Auto Confirm User", and choose the email and password yourself.
-- 2. Replace the email below with that user's email, then run this in the SQL Editor.

update public.profiles
set name = 'Bulls Captain (test)',
    role = 'captain',
    team = 'Watford Bulls',
    approval_status = 'approved',
    updated_at = timezone('utc', now())
where id = (select id from auth.users where email = 'captain@test.com');

-- Check the result: should return one row with role = captain and team = Watford Bulls.
select p.name, p.role, p.team, p.approval_status, u.email
from public.profiles p join auth.users u on u.id = p.id
where u.email = 'captain@test.com';
