-- Why a user removed or could not do an exercise. Captured by the one-tap
-- chips in the exercise log modal. Null for build_up rows and for rows saved
-- before this column existed. Existing RLS policies are row-level, so they
-- already cover the new column.
--
-- Applied with `supabase db query --linked --file ...` because the remote
-- migration history has drifted from this folder; `db push` would not be clean.

alter table public.exercise_preferences
  add column if not exists reason text
  check (reason is null or reason in (
    'no_equipment', 'too_hard', 'it_hurts', 'not_home_exercise', 'dont_like'
  ));

comment on column public.exercise_preferences.reason is
  'Why the user removed or could not do the exercise. Null for build_up rows and rows saved before this column existed.';
