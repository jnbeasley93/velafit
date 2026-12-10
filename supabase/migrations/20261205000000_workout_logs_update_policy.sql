drop policy if exists "Users can update own logs" on public.workout_logs;
create policy "Users can update own logs" on public.workout_logs
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
