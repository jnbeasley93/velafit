import { getExercisesForProfile, variantKey, isGymMode } from '../data/workouts';

/**
 * Time breakdown: given total session minutes and mind-game preference,
 * returns how many minutes go to workout, journal, and mind game.
 */
function getTimeBreakdown(totalMins, noMindGames) {
  if (totalMins <= 15) {
    if (noMindGames) return { workout: 15, journal: 0, mindGame: 0 };
    return { workout: 10, journal: 0, mindGame: 5 };
  }
  if (totalMins <= 30) {
    if (noMindGames) return { workout: 25, journal: 5, mindGame: 0 };
    return { workout: 20, journal: 7, mindGame: 3 };
  }
  if (totalMins <= 45) {
    if (noMindGames) return { workout: 35, journal: 10, mindGame: 0 };
    return { workout: 30, journal: 10, mindGame: 5 };
  }
  // 60+
  if (noMindGames) return { workout: 45, journal: 15, mindGame: 0 };
  return { workout: 40, journal: 12, mindGame: 8 };
}

/**
 * Estimate how many minutes an exercise takes based on its sets string.
 * Rough heuristic: parse the set/rep count and add rest time.
 * e.g. "3x10" → 3 sets × ~1.2min per set (work + rest) ≈ 3.6 min
 */
function estimateExerciseMinutes(exercise, intensityLevel) {
  const setsStr = exercise.sets?.[intensityLevel] || exercise.sets?.[2] || '3x10';
  const match = setsStr.match(/(\d+)x/);
  const numSets = match ? parseInt(match[1], 10) : 3;
  const restMins = (exercise.restSeconds || 60) / 60;
  // ~40s work per set + rest
  return numSets * (0.67 + restMins);
}

// Gym mode caps bodyweight work at two exercises: one warm-up and, if time
// allows, one finisher. Everything between them needs equipment.
const FINISHER_MIN_MAIN_MINS = 8;   // keep at least this much main work after reserving the finisher
const GYM_WARMUP_MINS = 2;          // one light exercise instead of the usual 5-minute warm-up

/**
 * Build a workout session from the user's fitness profile.
 *
 * @param {Object} fitnessProfile - User's fitness_profile from Supabase
 * @param {number} sessionMins    - Total session length in minutes
 * @param {boolean} noMindGames   - Whether user opted out of mind games
 * @param {number} [intensityLevel=2] - User's current intensity level (1-5)
 * @param {Set<string>} [removedIds]   - Exercise ids the user marked removed; skipped unless nothing else fits
 * @returns {{ warmup: Array, main: Array, breakdown: Object }}
 *
 * Gym mode (commercial gym access in play): one bodyweight warm-up, equipment
 * main work, and optionally one bodyweight finisher (core, push-up or lunge)
 * at the end of `main`. Never more than two bodyweight exercises, never a
 * household-tagged one.
 */
export function buildSession(fitnessProfile, sessionMins, noMindGames, intensityLevel = 2, removedIds = null) {
  const gymMode = isGymMode(fitnessProfile);
  const breakdown = getTimeBreakdown(sessionMins, noMindGames);
  const workoutMins = breakdown.workout;

  // One exercise per variant group across the whole session.
  const usedIds = new Set();
  const pickUnique = (category, count, level = intensityLevel, options = {}) => {
    const picked = [];
    const pool = getExercisesForProfile(fitnessProfile, category, 20, level, removedIds, options);
    for (const ex of pool) {
      if (picked.length >= count) break;
      const key = variantKey(ex);
      if (usedIds.has(key)) continue;
      usedIds.add(key);
      picked.push(ex);
    }
    return picked;
  };

  let warmup;
  let warmupTime;
  let finisher = null;

  if (gymMode) {
    // One bodyweight warm-up: cardio first, then core, then legs.
    warmup = [];
    for (const category of ['cardio', 'core', 'legs']) {
      warmup = pickUnique(category, 1, intensityLevel, { bodyweight: 'only' });
      if (warmup.length) break;
    }
    warmupTime = GYM_WARMUP_MINS;
  } else {
    // Always: 1 light cardio + 1 core/mobility. 30+ min sessions add a leg move.
    warmup = [
      ...pickUnique('cardio', 1),
      ...pickUnique('core', 1),
      ...(workoutMins >= 25 ? pickUnique('legs', 1, Math.min(intensityLevel, 2)) : []),
    ];
    warmupTime = 5;
  }

  // The time a cooldown used to take goes to the main block, and so does the
  // time a shorter gym warm-up frees up.
  let mainMins = Math.max(workoutMins - warmupTime, 5);

  if (gymMode) {
    // Optional finisher: a core move, a push-up variation or a lunge, only if
    // the main block keeps enough room after its time is set aside.
    const options = { bodyweight: 'only' };
    const candidates = [
      ...getExercisesForProfile(fitnessProfile, 'core', 20, intensityLevel, removedIds, options),
      ...getExercisesForProfile(fitnessProfile, 'push', 20, intensityLevel, removedIds, options),
      ...getExercisesForProfile(fitnessProfile, 'legs', 20, intensityLevel, removedIds, options)
        .filter((ex) => /lunge/i.test(ex.name)),
    ].filter((ex) => !usedIds.has(variantKey(ex)));
    if (candidates.length > 0) {
      const ex = candidates[Math.floor(Math.random() * candidates.length)];
      const exTime = estimateExerciseMinutes(ex, intensityLevel);
      if (mainMins - exTime >= FINISHER_MIN_MAIN_MINS) {
        finisher = ex;
        usedIds.add(variantKey(ex));
        mainMins -= exTime;
      }
    }
  }

  // Distribute across categories for balance (push, pull, legs, shoulders/arms)
  const categories = ['push', 'pull', 'legs', 'push', 'pull', 'legs', 'shoulders', 'arms', 'core'];
  const mainOptions = gymMode ? { bodyweight: 'exclude' } : {};
  const mainExercises = [];
  let remainingMins = mainMins;
  let catIndex = 0;

  while (remainingMins > 0 && catIndex < 20) {
    const category = categories[catIndex % categories.length];
    const candidates = getExercisesForProfile(fitnessProfile, category, 20, intensityLevel, removedIds, mainOptions)
      .filter((e) => !usedIds.has(variantKey(e)));

    if (candidates.length > 0) {
      const ex = candidates[0];
      const exTime = estimateExerciseMinutes(ex, intensityLevel);
      if (remainingMins - exTime < -2) {
        // Would go too far over: skip this category
        catIndex++;
        continue;
      }
      mainExercises.push(ex);
      usedIds.add(variantKey(ex));
      remainingMins -= exTime;
    }
    catIndex++;
  }

  if (finisher) mainExercises.push(finisher);

  return {
    warmup,
    main: mainExercises,
    breakdown,
  };
}
