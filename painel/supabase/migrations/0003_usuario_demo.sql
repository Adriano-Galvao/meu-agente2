-- Usuário demo da aula (fictício): demo@painel.com / Painel@2026
do $$
declare uid uuid := gen_random_uuid();
begin
  if exists (select 1 from auth.users where email = 'demo@painel.com') then
    return;
  end if;
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
    'demo@painel.com', crypt('Painel@2026', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{"nome":"Usuário Demo"}', now(), now(),
    '', '', '', ''
  );
  insert into auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, jsonb_build_object('sub', uid::text, 'email', 'demo@painel.com', 'email_verified', true), 'email', uid::text, now(), now(), now());
end $$;
