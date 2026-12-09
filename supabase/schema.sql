-- Crystal People Lite demo schema.
-- This intentionally uses permissive anon policies to match the hard-coded
-- demo login described in the build guide. It is not production security.

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text unique,
  role text not null default 'employee' check (role in ('manager', 'employee'))
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  review_month date not null,
  output_quality int not null check (output_quality between 1 and 5),
  attendance int not null check (attendance between 1 and 5),
  teamwork int not null check (teamwork between 1 and 5),
  comment text not null,
  created_at timestamptz not null default now(),
  unique (employee_id, review_month)
);

alter table public.employees enable row level security;
alter table public.reviews enable row level security;

-- RLS policies do not grant SQL table privileges by themselves. The browser
-- uses Supabase's anon role, so it needs both grants and matching RLS policies.
grant usage on schema public to anon, authenticated;
grant select on public.employees to anon, authenticated;
grant select, insert, update on public.reviews to anon, authenticated;

drop policy if exists "demo read employees" on public.employees;
create policy "demo read employees" on public.employees for select using (true);
drop policy if exists "demo add employees" on public.employees;
create policy "demo add employees" on public.employees for insert with check (true);
drop policy if exists "demo update employees" on public.employees;
create policy "demo update employees" on public.employees for update using (true) with check (true);

drop policy if exists "demo read reviews" on public.reviews;
create policy "demo read reviews" on public.reviews for select using (true);
drop policy if exists "demo insert reviews" on public.reviews;
create policy "demo insert reviews" on public.reviews for insert with check (true);
drop policy if exists "demo update reviews" on public.reviews;
create policy "demo update reviews" on public.reviews for update using (true) with check (true);

insert into public.employees (name, email) values
  ('Aarav Sharma', 'aarav@crystal.com'),
  ('Priya Nair', 'priya@crystal.com'),
  ('Rohan Mehta', 'rohan@crystal.com'),
  ('Sneha Iyer', 'sneha@crystal.com'),
  ('Karan Patel', 'karan@crystal.com'),
  ('Ananya Rao', 'ananya@crystal.com'),
  ('Vikram Singh', 'vikram@crystal.com'),
  ('Isha Das', 'isha@crystal.com'),
  ('Arjun Kumar', 'arjun@crystal.com'),
  ('Meera Joshi', 'meera@crystal.com'),
  ('Aditya Verma', 'aditya@crystal.com'),
  ('Neha Gupta', 'neha@crystal.com'),
  ('Siddharth Menon', 'sid@crystal.com'),
  ('Pooja Reddy', 'pooja@crystal.com'),
  ('Rahul Bhatt', 'rahul@crystal.com'),
  ('Divya Kapoor', 'divya@crystal.com'),
  ('Nikhil Shetty', 'nikhil@crystal.com'),
  ('Tanvi Desai', 'tanvi@crystal.com'),
  ('Manish Yadav', 'manish@crystal.com'),
  ('Riya Chopra', 'riya@crystal.com')
on conflict (email) do update set name = excluded.name;
