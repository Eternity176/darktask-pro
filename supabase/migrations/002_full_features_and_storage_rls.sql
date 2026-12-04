-- ============================================================================
-- Migration 002: Subtasks, Comments, Notifications, Storage RLS & Triggers
-- ============================================================================

create table if not exists public.task_subtasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  title text not null,
  is_done boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.task_comments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  is_read boolean not null default false,
  link_path text,
  created_at timestamptz not null default now()
);

-- Enable RLS
alter table public.task_subtasks enable row level security;
alter table public.task_comments enable row level security;
alter table public.notifications enable row level security;

-- Allow authenticated users to create additional workspaces
create policy "workspaces_insert_authenticated" on public.workspaces
  for insert with check (auth.uid() = owner_id);

-- Subtasks policies
create policy "subtasks_select_ws" on public.task_subtasks
  for select using (public.get_workspace_role(workspace_id) is not null);
create policy "subtasks_write_member_plus" on public.task_subtasks
  for all using (public.get_workspace_role(workspace_id) in ('owner', 'manager', 'member'))
  with check (public.get_workspace_role(workspace_id) in ('owner', 'manager', 'member'));

-- Comments policies (Viewer can read; Member+ can comment; Owner/Manager or author can delete)
create policy "comments_select_ws" on public.task_comments
  for select using (public.get_workspace_role(workspace_id) is not null);
create policy "comments_insert_member_plus" on public.task_comments
  for insert with check (public.get_workspace_role(workspace_id) in ('owner', 'manager', 'member'));
create policy "comments_delete_owner_mgr_or_author" on public.task_comments
  for delete using (
    public.get_workspace_role(workspace_id) in ('owner', 'manager')
    or author_id = auth.uid()
  );

-- Notifications policies
create policy "notifications_select_self" on public.notifications
  for select using (recipient_id = auth.uid());
create policy "notifications_update_self" on public.notifications
  for update using (recipient_id = auth.uid());

-- Auto-update updated_at on tasks
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute procedure public.touch_updated_at();

-- Private Storage Bucket for Workspace Files
insert into storage.buckets (id, name, public)
values ('workspace-files', 'workspace-files', false)
on conflict (id) do nothing;

-- Storage object path convention: <workspace_id>/<folder_id>/<filename>
create policy "storage_read_ws_member" on storage.objects
  for select using (
    bucket_id = 'workspace-files'
    and public.get_workspace_role((storage.foldername(name))[1]::uuid) is not null
  );

create policy "storage_upload_member_plus" on storage.objects
  for insert with check (
    bucket_id = 'workspace-files'
    and public.get_workspace_role((storage.foldername(name))[1]::uuid) in ('owner', 'manager', 'member')
  );

create policy "storage_delete_lead_or_owner" on storage.objects
  for delete using (
    bucket_id = 'workspace-files'
    and (
      public.get_workspace_role((storage.foldername(name))[1]::uuid) in ('owner', 'manager')
      or owner = auth.uid()
    )
  );
