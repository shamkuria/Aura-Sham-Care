-- Add foreign key constraints between public.appointments and public.profiles for PostgREST joins

DO $$
BEGIN
  -- Check and drop existing FK if referencing auth.users directly without relationship to profiles
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'appointments_student_id_fkey' AND table_name = 'appointments'
  ) THEN
    ALTER TABLE public.appointments DROP CONSTRAINT appointments_student_id_fkey;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'appointments_counselor_id_fkey' AND table_name = 'appointments'
  ) THEN
    ALTER TABLE public.appointments DROP CONSTRAINT appointments_counselor_id_fkey;
  END IF;
END $$;

ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_student_id_fkey
  FOREIGN KEY (student_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_counselor_id_fkey
  FOREIGN KEY (counselor_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
