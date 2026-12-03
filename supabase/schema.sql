-- SANAA database schema (already applied to the Supabase project "sanaa").
-- Every table has Row Level Security ON with NO policies, and the anon /
-- authenticated roles have no grants: the public Supabase keys can read or
-- change nothing. Only the server (Vercel functions, using the secret key)
-- can call the functions below.

create table public.settings (
  id smallint primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.products (
  id bigint generated always as identity primary key,
  position integer not null default 0,
  name text not null check (char_length(name) between 1 and 120),
  model text not null default 'stand' check (model in ('easel', 'combo', 'stand', 'laptop')),
  price text not null default '',
  description text not null default '',
  features text[] not null default '{}',
  photos text[] not null default '{}',
  updated_at timestamptz not null default now()
);
create index products_position_idx on public.products (position);

create table public.login_attempts (
  ip_hash text not null,
  at timestamptz not null default now()
);
create index login_attempts_ip_at_idx on public.login_attempts (ip_hash, at);

alter table public.settings enable row level security;
alter table public.products enable row level security;
alter table public.login_attempts enable row level security;
revoke all on public.settings, public.products, public.login_attempts from anon, authenticated;

-- Whole site as one JSON document (same shape the page uses).
create or replace function public.get_site()
returns jsonb language sql stable set search_path = '' as $$
  select coalesce((select data from public.settings where id = 1), '{}'::jsonb)
    || jsonb_build_object('products', coalesce((
      select jsonb_agg(jsonb_build_object(
        'n', p.name, 'model', p.model, 'price', p.price, 'd', p.description,
        'f', to_jsonb(p.features), 'photos', to_jsonb(p.photos)) order by p.position, p.id)
      from public.products p), '[]'::jsonb));
$$;

-- Saves texts and the full product list in one transaction.
create or replace function public.save_site(p_settings jsonb, p_products jsonb)
returns void language plpgsql set search_path = '' as $$
begin
  insert into public.settings (id, data, updated_at) values (1, p_settings, now())
  on conflict (id) do update set data = excluded.data, updated_at = now();

  delete from public.products where true;

  insert into public.products (position, name, model, price, description, features, photos)
  select (e.ord - 1)::int,
         e.p->>'n',
         coalesce(e.p->>'model', 'stand'),
         coalesce(e.p->>'price', ''),
         coalesce(e.p->>'d', ''),
         coalesce(array(select jsonb_array_elements_text(coalesce(e.p->'f', '[]'::jsonb))), '{}'),
         coalesce(array(select jsonb_array_elements_text(coalesce(e.p->'photos', '[]'::jsonb))), '{}')
  from jsonb_array_elements(p_products) with ordinality as e(p, ord);
end;
$$;

-- Brute-force protection: 5 failed logins per IP per 15 minutes.
create or replace function public.login_blocked(p_ip_hash text)
returns boolean language sql stable set search_path = '' as $$
  select count(*) >= 5 from public.login_attempts
  where ip_hash = p_ip_hash and at > now() - interval '15 minutes';
$$;

create or replace function public.login_record(p_ip_hash text, p_ok boolean)
returns void language plpgsql set search_path = '' as $$
begin
  delete from public.login_attempts where at < now() - interval '1 day';
  if p_ok then
    delete from public.login_attempts where ip_hash = p_ip_hash;
  else
    insert into public.login_attempts (ip_hash) values (p_ip_hash);
  end if;
end;
$$;

revoke execute on function public.get_site(), public.save_site(jsonb, jsonb),
  public.login_blocked(text), public.login_record(text, boolean) from public, anon, authenticated;
grant execute on function public.get_site(), public.save_site(jsonb, jsonb),
  public.login_blocked(text), public.login_record(text, boolean) to service_role;

-- Product photos: public to view (so visitors can see them), but there are no
-- upload/delete policies, so only the server with the secret key can write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
