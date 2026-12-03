-- Migration 002 (applied): server-token auth + photos stored in the database.
-- The Vercel functions call these with the public key plus SERVER_TOKEN.
-- Only the token's SHA-256 hash is stored here (public.server_token).
create extension if not exists pgcrypto with schema extensions;

create table public.server_token (
  id smallint primary key default 1 check (id = 1),
  token_hash text not null
);
alter table public.server_token enable row level security;
revoke all on public.server_token from anon, authenticated;

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  mime text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  data bytea not null check (octet_length(data) <= 4194304),
  created_at timestamptz not null default now()
);
alter table public.photos enable row level security;
revoke all on public.photos from anon, authenticated;

create or replace function public._require_token(p_token text)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if p_token is null or length(p_token) < 32 or not exists (
    select 1 from public.server_token
    where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
  ) then
    raise exception 'invalid server token' using errcode = '42501';
  end if;
end;
$$;

drop function public.save_site(jsonb, jsonb);
drop function public.login_blocked(text);
drop function public.login_record(text, boolean);

create or replace function public.save_site(p_token text, p_settings jsonb, p_products jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public._require_token(p_token);
  insert into public.settings (id, data, updated_at) values (1, p_settings, now())
  on conflict (id) do update set data = excluded.data, updated_at = now();
  delete from public.products where true;
  insert into public.products (position, name, model, price, description, features, photos)
  select (e.ord - 1)::int, e.p->>'n', coalesce(e.p->>'model', 'stand'), coalesce(e.p->>'price', ''),
         coalesce(e.p->>'d', ''),
         coalesce(array(select jsonb_array_elements_text(coalesce(e.p->'f', '[]'::jsonb))), '{}'),
         coalesce(array(select jsonb_array_elements_text(coalesce(e.p->'photos', '[]'::jsonb))), '{}')
  from jsonb_array_elements(p_products) with ordinality as e(p, ord);
end;
$$;

create or replace function public.login_blocked(p_token text, p_ip_hash text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._require_token(p_token);
  return (select count(*) >= 5 from public.login_attempts
          where ip_hash = p_ip_hash and at > now() - interval '15 minutes');
end;
$$;

create or replace function public.login_record(p_token text, p_ip_hash text, p_ok boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public._require_token(p_token);
  delete from public.login_attempts where at < now() - interval '1 day';
  if p_ok then
    delete from public.login_attempts where ip_hash = p_ip_hash;
  else
    insert into public.login_attempts (ip_hash) values (p_ip_hash);
  end if;
end;
$$;

create or replace function public.add_photo(p_token text, p_mime text, p_b64 text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  perform public._require_token(p_token);
  insert into public.photos (mime, data) values (p_mime, decode(p_b64, 'base64')) returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.get_site()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((select data from public.settings where id = 1), '{}'::jsonb)
    || jsonb_build_object('products', coalesce((
      select jsonb_agg(jsonb_build_object(
        'n', p.name, 'model', p.model, 'price', p.price, 'd', p.description,
        'f', to_jsonb(p.features), 'photos', to_jsonb(p.photos)) order by p.position, p.id)
      from public.products p), '[]'::jsonb));
$$;

create or replace function public.get_photo(p_id uuid)
returns table (mime text, b64 text) language sql stable security definer set search_path = '' as $$
  select mime, encode(data, 'base64') from public.photos where id = p_id;
$$;

revoke execute on function public._require_token(text) from public, anon, authenticated;
revoke execute on function public.get_site(), public.get_photo(uuid),
  public.save_site(text, jsonb, jsonb), public.login_blocked(text, text),
  public.login_record(text, text, boolean), public.add_photo(text, text, text) from public;
grant execute on function public.get_site(), public.get_photo(uuid),
  public.save_site(text, jsonb, jsonb), public.login_blocked(text, text),
  public.login_record(text, text, boolean), public.add_photo(text, text, text) to anon, service_role;
