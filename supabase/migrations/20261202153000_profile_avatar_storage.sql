-- Public profile pictures live in one fixed object per account.
-- Users can only write or remove their own object. SVG is deliberately excluded.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-avatars',
  'profile-avatars',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists profile_avatars_public_read on storage.objects;
create policy profile_avatars_public_read
on storage.objects
for select
to public
using (bucket_id = 'profile-avatars');

drop policy if exists profile_avatars_insert_own on storage.objects;
create policy profile_avatars_insert_own
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'profile-avatars'
  and name = auth.uid()::text || '/avatar'
);

drop policy if exists profile_avatars_update_own on storage.objects;
create policy profile_avatars_update_own
on storage.objects
for update
to authenticated
using (
  bucket_id = 'profile-avatars'
  and name = auth.uid()::text || '/avatar'
)
with check (
  bucket_id = 'profile-avatars'
  and name = auth.uid()::text || '/avatar'
);

drop policy if exists profile_avatars_delete_own on storage.objects;
create policy profile_avatars_delete_own
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'profile-avatars'
  and name = auth.uid()::text || '/avatar'
);

create or replace function public.validate_profile_avatar_url()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  production_url text := 'https://czxlgezjpzrxencmbxfl.supabase.co/storage/v1/object/public/profile-avatars/' || new.id::text || '/avatar';
  local_url text := 'http://127.0.0.1:54321/storage/v1/object/public/profile-avatars/' || new.id::text || '/avatar';
  localhost_url text := 'http://localhost:54321/storage/v1/object/public/profile-avatars/' || new.id::text || '/avatar';
begin
  if new.avatar_url is not distinct from old.avatar_url or new.avatar_url is null then
    return new;
  end if;
  if new.avatar_url not in (production_url, local_url, localhost_url) then
    raise exception 'invalid profile avatar' using errcode = '22023';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_validate_avatar_url on public.profiles;
create trigger profiles_validate_avatar_url
before update of avatar_url on public.profiles
for each row execute function public.validate_profile_avatar_url();

revoke all on function public.validate_profile_avatar_url() from public, anon, authenticated;
