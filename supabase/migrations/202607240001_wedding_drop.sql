create extension if not exists pgcrypto;

create table if not exists public.weddings (
  id uuid primary key default gen_random_uuid(),
  couple_names text not null check (char_length(couple_names) between 1 and 80),
  event_date date,
  public_token text not null unique default encode(gen_random_bytes(16), 'hex'),
  is_upload_open boolean not null default true,
  gallery_theme text not null default 'classic'
    check (gallery_theme in ('classic', 'garden', 'midnight')),
  camera_theme text not null default 'midnight'
    check (camera_theme in ('classic', 'garden', 'midnight')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings(id) on delete cascade,
  storage_path text not null unique,
  original_name text,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 15728640),
  status text not null default 'pending'
    check (status in ('pending', 'uploaded', 'hidden')),
  created_at timestamptz not null default now()
);

create index if not exists photos_wedding_created_idx
  on public.photos (wedding_id, created_at desc);

alter table public.weddings enable row level security;
alter table public.photos enable row level security;

-- All database access is intentionally performed by the app's server routes.
-- No anon or authenticated PostgREST policies are created.

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'wedding-photos',
  'wedding-photos',
  false,
  15728640,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists weddings_set_updated_at on public.weddings;
create trigger weddings_set_updated_at
before update on public.weddings
for each row execute function public.set_updated_at();
