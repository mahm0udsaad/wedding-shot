alter table public.weddings
  add column if not exists gallery_theme text not null default 'classic',
  add column if not exists camera_theme text not null default 'midnight';

do $$
begin
  alter table public.weddings
    add constraint weddings_gallery_theme_check
    check (gallery_theme in ('classic', 'garden', 'midnight'));
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter table public.weddings
    add constraint weddings_camera_theme_check
    check (camera_theme in ('classic', 'garden', 'midnight'));
exception
  when duplicate_object then null;
end $$;

notify pgrst, 'reload schema';
