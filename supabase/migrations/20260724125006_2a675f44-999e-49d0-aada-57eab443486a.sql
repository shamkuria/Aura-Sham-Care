
ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_student_id_profiles_fkey FOREIGN KEY (student_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD CONSTRAINT appointments_counselor_id_profiles_fkey FOREIGN KEY (counselor_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.feedback
  ADD CONSTRAINT feedback_student_id_profiles_fkey FOREIGN KEY (student_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD CONSTRAINT feedback_counselor_id_profiles_fkey FOREIGN KEY (counselor_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.session_notes
  ADD CONSTRAINT session_notes_student_id_profiles_fkey FOREIGN KEY (student_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD CONSTRAINT session_notes_counselor_id_profiles_fkey FOREIGN KEY (counselor_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.user_roles
  ADD CONSTRAINT user_roles_user_id_profiles_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
