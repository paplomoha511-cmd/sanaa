-- Luxe et Brillance : schéma (projet Supabase « sanaa », tables préfixées lb_).
-- Les fonctions Vercel appellent ces fonctions avec la clé publique + SERVER_TOKEN.
-- La base ne garde que le hash SHA-256 du token (lb_server_token).
create extension if not exists pgcrypto with schema extensions;

create table public.lb_settings (
  id smallint primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.lb_products (
  id bigint generated always as identity primary key,
  position integer not null default 0,
  cat text not null check (cat in ('parures', 'bracelets', 'mains', 'box')),
  name text not null check (char_length(name) between 1 and 80),
  name_ar text not null default '',
  tag text not null default '',
  price text not null default '',
  photo text not null default '',
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);
create index lb_products_position_idx on public.lb_products (position);

create table public.lb_photos (
  id uuid primary key default gen_random_uuid(),
  mime text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  data bytea not null check (octet_length(data) <= 4194304),
  created_at timestamptz not null default now()
);

create table public.lb_orders (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new', 'confirmed', 'shipped', 'done', 'cancelled')),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 30),
  name text not null check (char_length(name) between 1 and 60),
  phone text not null check (phone ~ '^0[5-7][0-9]{8}$'),
  wilaya text not null check (char_length(wilaya) between 1 and 40),
  commune text not null check (char_length(commune) between 1 and 60),
  delivery text not null check (char_length(delivery) <= 40),
  note text not null default '' check (char_length(note) <= 300),
  ip_hash text not null
);
create index lb_orders_created_idx on public.lb_orders (created_at desc);
create index lb_orders_ip_idx on public.lb_orders (ip_hash, created_at);

create table public.lb_login_attempts (
  ip_hash text not null,
  at timestamptz not null default now()
);
create index lb_login_attempts_idx on public.lb_login_attempts (ip_hash, at);

create table public.lb_server_token (
  id smallint primary key default 1 check (id = 1),
  token_hash text not null
);

alter table public.lb_settings enable row level security;
alter table public.lb_products enable row level security;
alter table public.lb_photos enable row level security;
alter table public.lb_orders enable row level security;
alter table public.lb_login_attempts enable row level security;
alter table public.lb_server_token enable row level security;
revoke all on public.lb_settings, public.lb_products, public.lb_photos, public.lb_orders,
  public.lb_login_attempts, public.lb_server_token from anon, authenticated;

create or replace function public.lb_require_token(p_token text)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if p_token is null or length(p_token) < 32 or not exists (
    select 1 from public.lb_server_token
    where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
  ) then
    raise exception 'invalid server token' using errcode = '42501';
  end if;
end;
$$;

-- Contenu public : réglages + produits.
create or replace function public.lb_get_site()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'settings', coalesce((select data from public.lb_settings where id = 1), '{}'::jsonb),
    'products', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', 'p' || p.id, 'cat', p.cat, 'name', p.name, 'ar', p.name_ar, 'tag', p.tag,
        'price', p.price, 'photo', p.photo, 'visible', p.visible)
        order by p.position, p.id)
      from public.lb_products p), '[]'::jsonb));
$$;

-- Remplace réglages et produits en une seule transaction.
create or replace function public.lb_save_site(p_token text, p_settings jsonb, p_products jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.lb_require_token(p_token);
  insert into public.lb_settings (id, data, updated_at) values (1, p_settings, now())
  on conflict (id) do update set data = excluded.data, updated_at = now();
  delete from public.lb_products where true;
  insert into public.lb_products (position, cat, name, name_ar, tag, price, photo, visible)
  select (e.ord - 1)::int, e.v->>'cat', e.v->>'name', coalesce(e.v->>'ar', ''), coalesce(e.v->>'tag', ''),
         coalesce(e.v->>'price', ''), coalesce(e.v->>'photo', ''), coalesce((e.v->>'visible')::boolean, true)
  from jsonb_array_elements(p_products) with ordinality as e(v, ord);
end;
$$;

create or replace function public.lb_login_blocked(p_token text, p_ip_hash text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.lb_require_token(p_token);
  return (select count(*) >= 5 from public.lb_login_attempts
          where ip_hash = p_ip_hash and at > now() - interval '15 minutes');
end;
$$;

create or replace function public.lb_login_record(p_token text, p_ip_hash text, p_ok boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.lb_require_token(p_token);
  delete from public.lb_login_attempts where at < now() - interval '1 day';
  if p_ok then
    delete from public.lb_login_attempts where ip_hash = p_ip_hash;
  else
    insert into public.lb_login_attempts (ip_hash) values (p_ip_hash);
  end if;
end;
$$;

create or replace function public.lb_add_photo(p_token text, p_mime text, p_b64 text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  perform public.lb_require_token(p_token);
  insert into public.lb_photos (mime, data) values (p_mime, decode(p_b64, 'base64')) returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.lb_get_photo(p_id uuid)
returns table (mime text, b64 text) language sql stable security definer set search_path = '' as $$
  select mime, encode(data, 'base64') from public.lb_photos where id = p_id;
$$;

-- Nouvelle commande (5 au maximum par IP toutes les 10 minutes).
create or replace function public.lb_add_order(p_token text, p_ip_hash text, p_order jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare new_id bigint;
begin
  perform public.lb_require_token(p_token);
  if (select count(*) from public.lb_orders where ip_hash = p_ip_hash and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'too many orders' using errcode = 'P0001', hint = 'rate_limited';
  end if;
  insert into public.lb_orders (items, name, phone, wilaya, commune, delivery, note, ip_hash)
  values (p_order->'items', p_order->>'name', p_order->>'phone', p_order->>'wilaya', p_order->>'commune',
          coalesce(p_order->>'delivery', ''), coalesce(p_order->>'note', ''), p_ip_hash)
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.lb_list_orders(p_token text, p_limit int default 200)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.lb_require_token(p_token);
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', o.id, 'at', o.created_at, 'status', o.status, 'items', o.items, 'name', o.name, 'phone', o.phone,
      'wilaya', o.wilaya, 'commune', o.commune, 'delivery', o.delivery, 'note', o.note) order by o.created_at desc)
    from (select * from public.lb_orders order by created_at desc limit least(greatest(p_limit, 1), 500)) o), '[]'::jsonb);
end;
$$;

create or replace function public.lb_set_order_status(p_token text, p_id bigint, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.lb_require_token(p_token);
  update public.lb_orders set status = p_status where id = p_id;
end;
$$;

revoke execute on function public.lb_require_token(text) from public, anon, authenticated;
revoke execute on function public.lb_get_site(), public.lb_get_photo(uuid),
  public.lb_save_site(text, jsonb, jsonb), public.lb_login_blocked(text, text),
  public.lb_login_record(text, text, boolean), public.lb_add_photo(text, text, text),
  public.lb_add_order(text, text, jsonb), public.lb_list_orders(text, int),
  public.lb_set_order_status(text, bigint, text) from public, authenticated;
grant execute on function public.lb_get_site(), public.lb_get_photo(uuid),
  public.lb_save_site(text, jsonb, jsonb), public.lb_login_blocked(text, text),
  public.lb_login_record(text, text, boolean), public.lb_add_photo(text, text, text),
  public.lb_add_order(text, text, jsonb), public.lb_list_orders(text, int),
  public.lb_set_order_status(text, bigint, text) to anon, service_role;
