-- Seed a default admin account in the project and ensure the user has an admin role.
DO $$
DECLARE
  admin_id uuid;
  existing_id uuid;
BEGIN
  SELECT id INTO existing_id FROM auth.users WHERE email = 'wanguijane1336@gmail.com';

  IF existing_id IS NULL THEN
    admin_id := gen_random_uuid();
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change,
      email_change_token_new, recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      admin_id, 'authenticated', 'authenticated',
      'wanguijane1336@gmail.com',
      crypt('JaneKuria', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Jane Wangui Kuria"}'::jsonb,
      now(), now(), '', '', '', ''
    );
    INSERT INTO auth.identities (
      id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
    ) VALUES (
      gen_random_uuid(), admin_id,
      format('{"sub":"%s","email":"%s"}', admin_id, 'wanguijane1336@gmail.com')::jsonb,
      'email', admin_id::text, now(), now(), now()
    );
  ELSE
    admin_id := existing_id;
    UPDATE auth.users
    SET encrypted_password = crypt('JaneKuria', gen_salt('bf')),
        raw_user_meta_data = '{"full_name":"Jane Wangui Kuria"}'::jsonb,
        email_confirmed_at = COALESCE(email_confirmed_at, now())
    WHERE id = admin_id;
  END IF;

  INSERT INTO public.profiles (id, full_name, email)
  VALUES (admin_id, 'Jane Wangui Kuria', 'wanguijane1336@gmail.com')
  ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, email = EXCLUDED.email;

  DELETE FROM public.user_roles WHERE user_id = admin_id;
  INSERT INTO public.user_roles (user_id, role) VALUES (admin_id, 'admin');

  UPDATE auth.users
  SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
  WHERE id = admin_id;
END $$;
