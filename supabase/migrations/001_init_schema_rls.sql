-- ============================================================================
-- DarkTask Pro — PostgreSQL Schema & 4-Tier RBAC Row Level Security (RLS)
-- Cấp độ: owner (1) > manager (2) > member (3) > viewer (4)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Enums
create type public.workspace_role as enum ('owner', 'manager', 'member', 'viewer');
create type public.task_status as enum ('todo', 'in_progress', 'review', 'done');
create type public.task_priority as enum ('low', 'medium', 'high', 'urgent');

-- 2. Core Tables
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  avatar_initials text not null default 'US',
  avatar_color text not null default '#A45CFC',
  created_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.workspace_role not null default 'member',
  joined_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  description text default '',
  color text not null default '#F44C1C',
  progress_pct int not null default 0 check (progress_pct between 0 and 100),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  description text default '',
  category text not null default 'Design',
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'medium',
  accent_color text not null default '#A45CFC',
  start_date date not null default current_date,
  due_date date not null default (current_date + 7),
  progress_pct int not null default 0 check (progress_pct between 0 and 100),
  assignee_id uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.folders (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  color text not null default '#1CBCFC',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.files (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  folder_id uuid references public.folders(id) on delete set null,
  name text not null,
  storage_path text not null,
  mime_type text not null default 'application/octet-stream',
  size_bytes bigint not null default 0,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 3. Helper function to resolve current user role without recursive RLS
create or replace function public.get_workspace_role(ws_id uuid)
returns public.workspace_role
language sql
security definer
stable
as $$
  select role
  from public.workspace_members
  where workspace_id = ws_id
    and user_id = auth.uid()
  limit 1;
$$;

-- 4. Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.folders enable row level security;
alter table public.files enable row level security;
alter table public.messages enable row level security;
alter table public.audit_logs enable row level security;

-- 5. RLS Policies
-- Profiles
create policy "profiles_select_authenticated" on public.profiles
  for select using (auth.role() = 'authenticated');
create policy "profiles_update_self" on public.profiles
  for update using (auth.uid() = id);

-- Workspaces
create policy "workspaces_select_member" on public.workspaces
  for select using (public.get_workspace_role(id) is not null);
create policy "workspaces_update_owner" on public.workspaces
  for update using (public.get_workspace_role(id) = 'owner');
create policy "workspaces_delete_owner" on public.workspaces
  for delete using (public.get_workspace_role(id) = 'owner');

-- Workspace Members (Owner manages all; Manager manages member/viewer)
create policy "members_select_same_ws" on public.workspace_members
  for select using (public.get_workspace_role(workspace_id) is not null);
create policy "members_insert_owner_or_manager" on public.workspace_members
  for insert with check (
    public.get_workspace_role(workspace_id) = 'owner'
    or (public.get_workspace_role(workspace_id) = 'manager' and role in ('member', 'viewer'))
  );
create policy "members_update_owner_or_manager" on public.workspace_members
  for update using (
    public.get_workspace_role(workspace_id) = 'owner'
    or (public.get_workspace_role(workspace_id) = 'manager' and role in ('member', 'viewer'))
  );
create policy "members_delete_owner" on public.workspace_members
  for delete using (public.get_workspace_role(workspace_id) = 'owner');

-- Projects (Owner & Manager CRUD; Member & Viewer read-only)
create policy "projects_select_all_roles" on public.projects
  for select using (public.get_workspace_role(workspace_id) is not null);
create policy "projects_write_lead" on public.projects
  for all using (public.get_workspace_role(workspace_id) in ('owner', 'manager'))
  with check (public.get_workspace_role(workspace_id) in ('owner', 'manager'));

-- Tasks (Owner/Manager full; Member can create & update up to 'review'; Viewer read-only)
create policy "tasks_select_all_roles" on public.tasks
  for select using (public.get_workspace_role(workspace_id) is not null);
create policy "tasks_insert_member_plus" on public.tasks
  for insert with check (public.get_workspace_role(workspace_id) in ('owner', 'manager', 'member'));
create policy "tasks_update_rbac" on public.tasks
  for update using (
    public.get_workspace_role(workspace_id) in ('owner', 'manager')
    or (public.get_workspace_role(workspace_id) = 'member' and (assignee_id = auth.uid() or created_by = auth.uid()))
  )
  with check (
    public.get_workspace_role(workspace_id) in ('owner', 'manager')
    or (public.get_workspace_role(workspace_id) = 'member' and status <> 'done')
  );
create policy "tasks_delete_lead" on public.tasks
  for delete using (public.get_workspace_role(workspace_id) in ('owner', 'manager'));

-- Folders & Files
create policy "folders_select_all" on public.folders
  for select using (public.get_workspace_role(workspace_id) is not null);
create policy "folders_write_lead" on public.folders
  for all using (public.get_workspace_role(workspace_id) in ('owner', 'manager'))
  with check (public.get_workspace_role(workspace_id) in ('owner', 'manager'));

create policy "files_select_all" on public.files
  for select using (public.get_workspace_role(workspace_id) is not null);
create policy "files_insert_member_plus" on public.files
  for insert with check (public.get_workspace_role(workspace_id) in ('owner', 'manager', 'member'));
create policy "files_delete_owner_mgr_or_uploader" on public.files
  for delete using (
    public.get_workspace_role(workspace_id) in ('owner', 'manager')
    or (public.get_workspace_role(workspace_id) = 'member' and uploaded_by = auth.uid())
  );

-- Messages
create policy "messages_select_all" on public.messages
  for select using (public.get_workspace_role(workspace_id) is not null);
create policy "messages_insert_member_plus" on public.messages
  for insert with check (public.get_workspace_role(workspace_id) in ('owner', 'manager', 'member'));

-- Audit Logs (Owner & Manager read-only)
create policy "audit_select_lead" on public.audit_logs
  for select using (public.get_workspace_role(workspace_id) in ('owner', 'manager'));

-- 6. Auto-create Profile & Default Workspace on Signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
declare
  new_ws_id uuid;
  display_name text;
begin
  display_name := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));
  insert into public.profiles (id, email, full_name, avatar_initials)
  values (new.id, new.email, display_name, upper(left(display_name, 2)));

  insert into public.workspaces (name, slug, owner_id)
  values (display_name || ' Workspace', 'ws-' || left(new.id::text, 8), new.id)
  returning id into new_ws_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (new_ws_id, new.id, 'owner');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
