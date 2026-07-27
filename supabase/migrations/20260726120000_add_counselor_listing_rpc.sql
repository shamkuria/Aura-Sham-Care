CREATE OR REPLACE FUNCTION public.get_available_counselors()
RETURNS TABLE (
  id UUID,
  full_name TEXT,
  program TEXT,
  email TEXT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id,
    p.full_name,
    p.program,
    p.email
  FROM public.user_roles AS ur
  JOIN public.profiles AS p ON p.id = ur.user_id
  WHERE ur.role = 'counselor'
  ORDER BY p.full_name, p.program;
$$;

GRANT EXECUTE ON FUNCTION public.get_available_counselors() TO authenticated;
