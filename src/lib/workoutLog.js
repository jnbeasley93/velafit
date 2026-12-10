import { supabase } from './supabase';
import { localDateStr } from './dates';

// Names of the session's exercises that have an exercise_logs row for this
// session, in session order. Planned-but-skipped and removed exercises have
// no row, so they never appear. `fallbackIds` is used only if the read fails.
export async function loggedExerciseNames(userId, sessionId, exerciseObjects, fallbackIds = null) {
  let ids = fallbackIds || new Set();
  if (sessionId) {
    const { data, error } = await supabase
      .from('exercise_logs')
      .select('exercise_id')
      .eq('user_id', userId)
      .eq('session_id', sessionId);
    if (error) console.warn('[workoutLog] exercise log read failed:', error);
    else ids = new Set((data || []).map((r) => r.exercise_id));
  }
  const seen = new Set();
  const names = [];
  for (const ex of exerciseObjects || []) {
    if (!ids.has(ex.id) || seen.has(ex.id)) continue;
    seen.add(ex.id);
    names.push(ex.name);
  }
  return names;
}

// Writes the completed workout. Ratings and the journal entry are filled in
// later by updateWorkoutRow on this same row. Returns { id, error }.
export async function insertCompletedWorkout({ userId, sessionMins, isImpromptu, exerciseObjects, sessionId }) {
  const names = await loggedExerciseNames(userId, sessionId, exerciseObjects);
  const { data, error } = await supabase
    .from('workout_logs')
    .insert({
      user_id: userId,
      date: localDateStr(),
      session_length: sessionMins || 30,
      is_impromptu: isImpromptu || false,
      exercises_completed: names,
    })
    .select('id')
    .single();
  return { id: data?.id ?? null, error };
}

// Updates fields on an existing workout row. An update that matches no row
// (for example one blocked by row-level security) is reported as an error
// instead of passing silently.
export async function updateWorkoutRow(id, patch) {
  const { data, error } = await supabase
    .from('workout_logs')
    .update(patch)
    .eq('id', id)
    .select('id');
  if (error) return { error };
  if (!data || data.length === 0) return { error: new Error('No workout row was updated') };
  return { error: null };
}
