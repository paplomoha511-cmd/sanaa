-- Migration 002 : les fonctions Evoria ne sont appelées que par le serveur (rôle anon + SERVER_TOKEN).
revoke execute on function public.evoria_get_site(), public.evoria_get_photo(uuid),
  public.evoria_save_site(text, jsonb, jsonb), public.evoria_login_blocked(text, text),
  public.evoria_login_record(text, text, boolean), public.evoria_add_photo(text, text, text) from authenticated;
