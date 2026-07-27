-- Provision Elias Karanja (Counselor) and Jane Wangui Kuria (Admin), and fix RLS policies for counselor visibility.

-- 1. Update RLS policy on profiles so authenticated users can select profiles of counselors
DROP POLICY IF EXISTS "profiles_self_select" ON public.profiles;

CREATE POLICY "profiles_self_select" ON public.profiles FOR SELECT TO authenticated
  USING (
    auth.uid() = id
    OR public.has_role(id, 'counselor'::public.app_role)
    OR public.has_role(auth.uid(), 'counselor'::public.app_role)
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  );

-- 2. Provision Elias Karanja as Counselor
DO $$
DECLARE
  counselor_id uuid;
  existing_counselor_id uuid;
BEGIN
  SELECT id INTO existing_counselor_id FROM auth.users WHERE email = 'karanjaelias5@gmail.com';

  IF existing_counselor_id IS NULL THEN
    counselor_id := gen_random_uuid();
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change,
      email_change_token_new, recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      counselor_id, 'authenticated', 'authenticated',
      'karanjaelias5@gmail.com',
      crypt('Eliaskaranja2026', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"],"role":"counselor"}'::jsonb,
      '{"full_name":"Elias Karanja"}'::jsonb,
      now(), now(), '', '', '', ''
    );
    INSERT INTO auth.identities (
      id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
    ) VALUES (
      gen_random_uuid(), counselor_id,
      format('{"sub":"%s","email":"%s"}', counselor_id, 'karanjaelias5@gmail.com')::jsonb,
      'email', counselor_id::text, now(), now(), now()
    );
  ELSE
    counselor_id := existing_counselor_id;
    UPDATE auth.users
    SET encrypted_password = crypt('Eliaskaranja2026', gen_salt('bf')),
        raw_user_meta_data = '{"full_name":"Elias Karanja"}'::jsonb,
        raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"counselor"}'::jsonb,
        email_confirmed_at = COALESCE(email_confirmed_at, now())
    WHERE id = counselor_id;
  END IF;

  INSERT INTO public.profiles (id, full_name, email, program)
  VALUES (counselor_id, 'Elias Karanja', 'karanjaelias5@gmail.com', 'Senior Campus Counselor')
  ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, email = EXCLUDED.email, program = EXCLUDED.program;

  DELETE FROM public.user_roles WHERE user_id = counselor_id;
  INSERT INTO public.user_roles (user_id, role) VALUES (counselor_id, 'counselor');
END $$;

-- 3. Provision Admin (Jane Wangui Kuria - wanguijane1336@gmail.com)
DO $$
DECLARE
  admin_id uuid;
  existing_admin_id uuid;
BEGIN
  SELECT id INTO existing_admin_id FROM auth.users WHERE email = 'wanguijane1336@gmail.com';

  IF existing_admin_id IS NULL THEN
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
      '{"provider":"email","providers":["email"],"role":"admin"}'::jsonb,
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
    admin_id := existing_admin_id;
    UPDATE auth.users
    SET encrypted_password = crypt('JaneKuria', gen_salt('bf')),
        raw_user_meta_data = '{"full_name":"Jane Wangui Kuria"}'::jsonb,
        raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb,
        email_confirmed_at = COALESCE(email_confirmed_at, now())
    WHERE id = admin_id;
  END IF;

  INSERT INTO public.profiles (id, full_name, email, program)
  VALUES (admin_id, 'Jane Wangui Kuria', 'wanguijane1336@gmail.com', 'Campus Administrator')
  ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, email = EXCLUDED.email, program = EXCLUDED.program;

  DELETE FROM public.user_roles WHERE user_id = admin_id;
  INSERT INTO public.user_roles (user_id, role) VALUES (admin_id, 'admin');
END $$;
