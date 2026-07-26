-- Enable pgcrypto for crypt() / gen_salt() used in password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- provision_counselor_account: Creates a counselor user entirely in SQL.
-- Runs as SECURITY DEFINER (postgres role) so it can insert into auth.users
-- without needing a service role key on the client side.
-- Only callable by admins.

CREATE OR REPLACE FUNCTION public.provision_counselor_account(
  _email TEXT,
  _full_name TEXT,
  _password TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  new_user_id uuid;
  existing_id uuid;
BEGIN
  -- Only admins can call this
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;

  -- Validate email
  IF _email IS NULL OR _email = '' THEN
    RAISE EXCEPTION 'Email is required';
  END IF;

  -- Check if user already exists
  SELECT id INTO existing_id FROM auth.users WHERE email = lower(trim(_email));

  IF existing_id IS NOT NULL THEN
    -- User exists — just ensure they have the counselor role
    DELETE FROM public.user_roles WHERE user_id = existing_id;
    INSERT INTO public.user_roles (user_id, role) VALUES (existing_id, 'counselor');

    UPDATE public.profiles
      SET full_name = COALESCE(NULLIF(trim(_full_name), ''), full_name)
      WHERE id = existing_id;

    RETURN json_build_object('user_id', existing_id, 'already_existed', true);
  END IF;

  -- Create brand new user
  new_user_id := gen_random_uuid();

  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, email_change,
    email_change_token_new, recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    new_user_id, 'authenticated', 'authenticated',
    lower(trim(_email)),
    extensions.crypt(_password, extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    json_build_object('full_name', COALESCE(NULLIF(trim(_full_name), ''), split_part(_email, '@', 1)))::jsonb,
    now(), now(), '', '', '', ''
  );

  INSERT INTO auth.identities (
    id, user_id, identity_data, provider, provider_id,
    last_sign_in_at, created_at, updated_at
  ) VALUES (
    gen_random_uuid(), new_user_id,
    json_build_object('sub', new_user_id::text, 'email', lower(trim(_email)))::jsonb,
    'email', new_user_id::text,
    now(), now(), now()
  );

  -- Profile + role are created by the handle_new_user trigger,
  -- but the trigger assigns 'student' by default, so override to counselor.
  DELETE FROM public.user_roles WHERE user_id = new_user_id;
  INSERT INTO public.user_roles (user_id, role) VALUES (new_user_id, 'counselor');

  RETURN json_build_object('user_id', new_user_id, 'already_existed', false);
END;
$$;

GRANT EXECUTE ON FUNCTION public.provision_counselor_account(TEXT, TEXT, TEXT) TO authenticated;
