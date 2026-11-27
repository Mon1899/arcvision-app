-- ============================================================
-- Arc Vision Site Ledger — Supabase schema
-- Run this once in Supabase Studio: SQL Editor -> New query -> paste -> Run
-- ============================================================

create extension if not exists pgcrypto;

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Untitled Project',
  client_name text default '',
  address text default '',
  start_date date default current_date,
  fee_percent numeric not null default 15,
  currency text not null default 'EGP',
  share_code text unique,
  archived_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table projects add column if not exists archived_at timestamptz;

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  name text not null,
  sort_order int default 0,
  progress_percent numeric default 0
);

alter table categories add column if not exists progress_percent numeric default 0;

create table if not exists quotation_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  category_id uuid references categories(id) on delete set null,
  description text not null default '',
  quantity numeric not null default 1,
  unit_price numeric not null default 0,
  notes text default '',
  sort_order int default 0,
  created_at timestamptz default now()
);

create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  category_id uuid references categories(id) on delete set null,
  date date not null default current_date,
  amount numeric not null,
  description text default '',
  paid_by text not null default 'engineer',
  receipt_url text,
  notes text default '',
  created_at timestamptz default now()
);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  date date not null default current_date,
  amount numeric not null,
  description text default '',
  doc_url text,
  created_at timestamptz default now()
);

create table if not exists refunds (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  date date not null default current_date,
  amount numeric not null,
  description text default '',
  linked_expense_id uuid references expenses(id) on delete set null,
  doc_url text,
  created_at timestamptz default now()
);

create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  name text not null,
  file_url text not null,
  file_type text default 'image',
  size_bytes bigint default 0,
  added_date date default current_date
);

create table if not exists project_contacts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  contact_type text not null default 'contractor', -- 'contractor' | 'supplier'
  name text not null,
  id_number text default '',
  phone text default '',
  photo_url text,
  notes text default '',
  created_at timestamptz default now()
);

create table if not exists wallet_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  date date not null default current_date,
  amount numeric not null,
  description text default '',
  category text default ''
);

create table if not exists wallet_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  starting_cash numeric default 0,
  currency text default 'EGP'
);

alter table projects enable row level security;
alter table categories enable row level security;
alter table expenses enable row level security;
alter table payments enable row level security;
alter table refunds enable row level security;
alter table documents enable row level security;
alter table project_contacts enable row level security;
alter table quotation_items enable row level security;
alter table wallet_entries enable row level security;
alter table wallet_settings enable row level security;

drop policy if exists "own projects" on projects;
create policy "own projects" on projects for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own categories" on categories;
create policy "own categories" on categories for all
  using (exists (select 1 from projects p where p.id = categories.project_id and p.user_id = auth.uid()))
  with check (exists (select 1 from projects p where p.id = categories.project_id and p.user_id = auth.uid()));

drop policy if exists "own expenses" on expenses;
create policy "own expenses" on expenses for all
  using (exists (select 1 from projects p where p.id = expenses.project_id and p.user_id = auth.uid()))
  with check (exists (select 1 from projects p where p.id = expenses.project_id and p.user_id = auth.uid()));

drop policy if exists "own payments" on payments;
create policy "own payments" on payments for all
  using (exists (select 1 from projects p where p.id = payments.project_id and p.user_id = auth.uid()))
  with check (exists (select 1 from projects p where p.id = payments.project_id and p.user_id = auth.uid()));

drop policy if exists "own refunds" on refunds;
create policy "own refunds" on refunds for all
  using (exists (select 1 from projects p where p.id = refunds.project_id and p.user_id = auth.uid()))
  with check (exists (select 1 from projects p where p.id = refunds.project_id and p.user_id = auth.uid()));

drop policy if exists "own documents" on documents;
create policy "own documents" on documents for all
  using (exists (select 1 from projects p where p.id = documents.project_id and p.user_id = auth.uid()))
  with check (exists (select 1 from projects p where p.id = documents.project_id and p.user_id = auth.uid()));

drop policy if exists "own project contacts" on project_contacts;
create policy "own project contacts" on project_contacts for all
  using (exists (select 1 from projects p where p.id = project_contacts.project_id and p.user_id = auth.uid()))
  with check (exists (select 1 from projects p where p.id = project_contacts.project_id and p.user_id = auth.uid()));

drop policy if exists "own quotation items" on quotation_items;
create policy "own quotation items" on quotation_items for all
  using (exists (select 1 from projects p where p.id = quotation_items.project_id and p.user_id = auth.uid()))
  with check (exists (select 1 from projects p where p.id = quotation_items.project_id and p.user_id = auth.uid()));

drop policy if exists "own wallet entries" on wallet_entries;
create policy "own wallet entries" on wallet_entries for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own wallet settings" on wallet_settings;
create policy "own wallet settings" on wallet_settings for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
  values ('attachments', 'attachments', true)
  on conflict (id) do nothing;

drop policy if exists "Users upload own attachments" on storage.objects;
create policy "Users upload own attachments" on storage.objects for insert
  with check (bucket_id = 'attachments' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Public read attachments" on storage.objects;
create policy "Public read attachments" on storage.objects for select
  using (bucket_id = 'attachments');

drop policy if exists "Users delete own attachments" on storage.objects;
create policy "Users delete own attachments" on storage.objects for delete
  using (bucket_id = 'attachments' and auth.uid()::text = (storage.foldername(name))[1]);

create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists projects_set_updated_at on projects;
create trigger projects_set_updated_at before update on projects
  for each row execute function set_updated_at();

-- ============================================================
-- TEAM ACCOUNTS: admins invite engineers by email, assign them
-- to projects, and send in-app notifications.
-- ============================================================

create table if not exists team_members (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users(id) on delete cascade,
  member_id uuid references auth.users(id) on delete set null,
  email text not null,
  status text not null default 'pending', -- 'pending' | 'active'
  invited_at timestamptz default now(),
  joined_at timestamptz,
  unique(admin_id, email)
);

create table if not exists project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  member_id uuid not null references auth.users(id) on delete cascade,
  email text default '',
  assigned_by uuid references auth.users(id),
  assigned_at timestamptz default now(),
  unique(project_id, member_id)
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  sender_id uuid references auth.users(id),
  project_id uuid references projects(id) on delete cascade,
  type text not null default 'message', -- 'assigned' | 'message'
  title text not null,
  message text default '',
  is_read boolean not null default false,
  created_at timestamptz default now()
);

-- Shared access-check used by every project-scoped table below.
-- A project is accessible to its owner AND to anyone assigned to it.
create or replace function is_project_member(pid uuid) returns boolean
language sql security definer stable as $$
  select exists (select 1 from projects p where p.id = pid and p.user_id = auth.uid())
      or exists (select 1 from project_members pm where pm.project_id = pid and pm.member_id = auth.uid());
$$;

alter table team_members enable row level security;
alter table project_members enable row level security;
alter table notifications enable row level security;

-- team_members: admin manages their own roster; an invited person can
-- claim their own pending row once they sign up with the matching email.
drop policy if exists "admin manages team members" on team_members;
create policy "admin manages team members" on team_members for all
  using (admin_id = auth.uid()) with check (admin_id = auth.uid());

drop policy if exists "member views own membership" on team_members;
create policy "member views own membership" on team_members for select
  using (member_id = auth.uid());

drop policy if exists "member claims own invite" on team_members;
create policy "member claims own invite" on team_members for update
  using (email = (auth.jwt() ->> 'email') and member_id is null)
  with check (email = (auth.jwt() ->> 'email'));

-- project_members: only the project owner assigns/removes; an assigned
-- member can see their own assignment rows.
drop policy if exists "owner manages project members" on project_members;
create policy "owner manages project members" on project_members for all
  using (exists (select 1 from projects p where p.id = project_members.project_id and p.user_id = auth.uid()))
  with check (exists (select 1 from projects p where p.id = project_members.project_id and p.user_id = auth.uid()));

drop policy if exists "member views own assignment" on project_members;
create policy "member views own assignment" on project_members for select
  using (member_id = auth.uid());

-- notifications: only the recipient can read/update(mark read)/delete theirs;
-- anyone can send one (sender_id must be themselves).
drop policy if exists "recipient manages own notifications" on notifications;
create policy "recipient manages own notifications" on notifications for select
  using (recipient_id = auth.uid());
drop policy if exists "recipient updates own notifications" on notifications;
create policy "recipient updates own notifications" on notifications for update
  using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());
drop policy if exists "recipient deletes own notifications" on notifications;
create policy "recipient deletes own notifications" on notifications for delete
  using (recipient_id = auth.uid());
drop policy if exists "sender creates notifications" on notifications;
create policy "sender creates notifications" on notifications for insert
  with check (sender_id = auth.uid());

-- ---------- Extend project access to assigned team members ----------
-- Projects: everyone assigned can SELECT; only the owner can write.
drop policy if exists "own projects" on projects;
drop policy if exists "select own or assigned projects" on projects;
create policy "select own or assigned projects" on projects for select
  using (
    auth.uid() = user_id
    or exists (select 1 from project_members pm where pm.project_id = projects.id and pm.member_id = auth.uid())
  );
drop policy if exists "insert own projects" on projects;
create policy "insert own projects" on projects for insert with check (auth.uid() = user_id);
drop policy if exists "update own projects" on projects;
create policy "update own projects" on projects for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "delete own projects" on projects;
create policy "delete own projects" on projects for delete using (auth.uid() = user_id);

-- Child tables: owner OR assigned member gets full read/write access.
drop policy if exists "own categories" on categories;
drop policy if exists "project member categories" on categories;
create policy "project member categories" on categories for all
  using (is_project_member(project_id)) with check (is_project_member(project_id));

drop policy if exists "own expenses" on expenses;
drop policy if exists "project member expenses" on expenses;
create policy "project member expenses" on expenses for all
  using (is_project_member(project_id)) with check (is_project_member(project_id));

drop policy if exists "own payments" on payments;
drop policy if exists "project member payments" on payments;
create policy "project member payments" on payments for all
  using (is_project_member(project_id)) with check (is_project_member(project_id));

drop policy if exists "own refunds" on refunds;
drop policy if exists "project member refunds" on refunds;
create policy "project member refunds" on refunds for all
  using (is_project_member(project_id)) with check (is_project_member(project_id));

drop policy if exists "own documents" on documents;
drop policy if exists "project member documents" on documents;
create policy "project member documents" on documents for all
  using (is_project_member(project_id)) with check (is_project_member(project_id));

drop policy if exists "own project contacts" on project_contacts;
drop policy if exists "project member contacts" on project_contacts;
create policy "project member contacts" on project_contacts for all
  using (is_project_member(project_id)) with check (is_project_member(project_id));

drop policy if exists "own quotation items" on quotation_items;
drop policy if exists "project member quotation items" on quotation_items;
create policy "project member quotation items" on quotation_items for all
  using (is_project_member(project_id)) with check (is_project_member(project_id));

-- Since assigned members can no longer UPDATE the projects row directly,
-- keep "last updated" accurate via a trigger instead of client-side writes.
create or replace function touch_project_updated_at() returns trigger
language plpgsql security definer as $$
begin
  update projects set updated_at = now() where id = coalesce(new.project_id, old.project_id);
  return coalesce(new, old);
end;
$$;

drop trigger if exists touch_project_on_expenses on expenses;
create trigger touch_project_on_expenses after insert or update or delete on expenses
  for each row execute function touch_project_updated_at();

drop trigger if exists touch_project_on_payments on payments;
create trigger touch_project_on_payments after insert or update or delete on payments
  for each row execute function touch_project_updated_at();

drop trigger if exists touch_project_on_refunds on refunds;
create trigger touch_project_on_refunds after insert or update or delete on refunds
  for each row execute function touch_project_updated_at();
