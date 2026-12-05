-- Evoria : schéma de la base (projet Supabase « sanaa », tables préfixées evoria_).
-- Les fonctions Vercel appellent ces fonctions avec la clé publique + SERVER_TOKEN.
-- La base ne garde que le hash SHA-256 du token (evoria_server_token).
create extension if not exists pgcrypto with schema extensions;

create table public.evoria_settings (
  id smallint primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.evoria_collections (
  id bigint generated always as identity primary key,
  position integer not null default 0,
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,40}$'),
  name text not null check (char_length(name) between 1 and 80),
  name_ar text not null default '',
  tagline text not null default '',
  description text not null default '',
  format text not null default 'tall' check (format in ('classic', 'tall', 'slim', 'mini', 'candy', 'pouch')),
  bg1 text not null default '#f7efe2',
  bg2 text not null default '#e9d6b0',
  accent text not null default '#b8893a',
  dark boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.evoria_products (
  id bigint generated always as identity primary key,
  collection_id bigint not null references public.evoria_collections (id) on delete cascade,
  position integer not null default 0,
  name text not null check (char_length(name) between 1 and 80),
  name_ar text not null default '',
  note text not null default '',
  price text not null default '',
  color1 text not null default '#ffffff',
  color2 text not null default '#cccccc',
  photo text not null default '',
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);
create index evoria_products_collection_idx on public.evoria_products (collection_id, position);

create table public.evoria_photos (
  id uuid primary key default gen_random_uuid(),
  mime text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  data bytea not null check (octet_length(data) <= 4194304),
  created_at timestamptz not null default now()
);

create table public.evoria_login_attempts (
  ip_hash text not null,
  at timestamptz not null default now()
);
create index evoria_login_attempts_idx on public.evoria_login_attempts (ip_hash, at);

create table public.evoria_server_token (
  id smallint primary key default 1 check (id = 1),
  token_hash text not null
);

alter table public.evoria_settings enable row level security;
alter table public.evoria_collections enable row level security;
alter table public.evoria_products enable row level security;
alter table public.evoria_photos enable row level security;
alter table public.evoria_login_attempts enable row level security;
alter table public.evoria_server_token enable row level security;
revoke all on public.evoria_settings, public.evoria_collections, public.evoria_products,
  public.evoria_photos, public.evoria_login_attempts, public.evoria_server_token from anon, authenticated;

create or replace function public.evoria_require_token(p_token text)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if p_token is null or length(p_token) < 32 or not exists (
    select 1 from public.evoria_server_token
    where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
  ) then
    raise exception 'invalid server token' using errcode = '42501';
  end if;
end;
$$;

-- Tout le site en un document JSON (réglages + collections avec leurs produits).
create or replace function public.evoria_get_site()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'settings', coalesce((select data from public.evoria_settings where id = 1), '{}'::jsonb),
    'collections', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.slug, 'name', c.name, 'ar', c.name_ar, 'tagline', c.tagline, 'text', c.description,
        'format', c.format, 'bg', jsonb_build_array(c.bg1, c.bg2), 'accent', c.accent, 'dark', c.dark,
        'products', coalesce((
          select jsonb_agg(jsonb_build_object(
            'name', p.name, 'ar', p.name_ar, 'note', p.note, 'price', p.price,
            'c', jsonb_build_array(p.color1, p.color2), 'photo', p.photo, 'visible', p.visible)
            order by p.position, p.id)
          from public.evoria_products p where p.collection_id = c.id), '[]'::jsonb))
        order by c.position, c.id)
      from public.evoria_collections c), '[]'::jsonb));
$$;

-- Remplace réglages, collections et produits en une seule transaction.
create or replace function public.evoria_save_site(p_token text, p_settings jsonb, p_collections jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  col record;
  new_id bigint;
begin
  perform public.evoria_require_token(p_token);
  insert into public.evoria_settings (id, data, updated_at) values (1, p_settings, now())
  on conflict (id) do update set data = excluded.data, updated_at = now();

  delete from public.evoria_collections where true; -- les produits partent en cascade

  for col in select e.c, e.ord from jsonb_array_elements(p_collections) with ordinality as e(c, ord) loop
    insert into public.evoria_collections (position, slug, name, name_ar, tagline, description, format, bg1, bg2, accent, dark)
    values ((col.ord - 1)::int, col.c->>'id', col.c->>'name', coalesce(col.c->>'ar', ''), coalesce(col.c->>'tagline', ''),
            coalesce(col.c->>'text', ''), coalesce(col.c->>'format', 'tall'), col.c->'bg'->>0, col.c->'bg'->>1,
            col.c->>'accent', coalesce((col.c->>'dark')::boolean, false))
    returning id into new_id;

    insert into public.evoria_products (collection_id, position, name, name_ar, note, price, color1, color2, photo, visible)
    select new_id, (p.ord - 1)::int, p.v->>'name', coalesce(p.v->>'ar', ''), coalesce(p.v->>'note', ''),
           coalesce(p.v->>'price', ''), p.v->'c'->>0, p.v->'c'->>1, coalesce(p.v->>'photo', ''),
           coalesce((p.v->>'visible')::boolean, true)
    from jsonb_array_elements(coalesce(col.c->'products', '[]'::jsonb)) with ordinality as p(v, ord);
  end loop;
end;
$$;

create or replace function public.evoria_login_blocked(p_token text, p_ip_hash text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.evoria_require_token(p_token);
  return (select count(*) >= 5 from public.evoria_login_attempts
          where ip_hash = p_ip_hash and at > now() - interval '15 minutes');
end;
$$;

create or replace function public.evoria_login_record(p_token text, p_ip_hash text, p_ok boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.evoria_require_token(p_token);
  delete from public.evoria_login_attempts where at < now() - interval '1 day';
  if p_ok then
    delete from public.evoria_login_attempts where ip_hash = p_ip_hash;
  else
    insert into public.evoria_login_attempts (ip_hash) values (p_ip_hash);
  end if;
end;
$$;

create or replace function public.evoria_add_photo(p_token text, p_mime text, p_b64 text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  perform public.evoria_require_token(p_token);
  insert into public.evoria_photos (mime, data) values (p_mime, decode(p_b64, 'base64')) returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.evoria_get_photo(p_id uuid)
returns table (mime text, b64 text) language sql stable security definer set search_path = '' as $$
  select mime, encode(data, 'base64') from public.evoria_photos where id = p_id;
$$;

revoke execute on function public.evoria_require_token(text) from public, anon, authenticated;
revoke execute on function public.evoria_get_site(), public.evoria_get_photo(uuid),
  public.evoria_save_site(text, jsonb, jsonb), public.evoria_login_blocked(text, text),
  public.evoria_login_record(text, text, boolean), public.evoria_add_photo(text, text, text) from public;
grant execute on function public.evoria_get_site(), public.evoria_get_photo(uuid),
  public.evoria_save_site(text, jsonb, jsonb), public.evoria_login_blocked(text, text),
  public.evoria_login_record(text, text, boolean), public.evoria_add_photo(text, text, text) to anon, service_role;
