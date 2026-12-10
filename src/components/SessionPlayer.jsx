import { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { localDateStr } from '../lib/dates';
import { sendTag } from '../lib/oneSignal';
import { insertCompletedWorkout, updateWorkoutRow } from '../lib/workoutLog';
import { requestWakeLock, releaseWakeLock } from '../lib/wakeLock';
import ExerciseLogModal from './ExerciseLogModal';
import styles from './SessionPlayer.module.css';

const CIRCLE_R = 70;
const CIRCLE_C = 2 * Math.PI * CIRCLE_R;

// ─────────────────────────────────────────────
// Phase: Workout
// ─────────────────────────────────────────────

function ExerciseView({ exercise, intensityLevel, onDone }) {
  const [howToOpen, setHowToOpen] = useState(false);
  const setsLabel = exercise.sets?.[intensityLevel] || exercise.sets?.[2] || '3x10';

  return (
    <div className={styles.exerciseCard}>
      <div className={styles.exerciseHeader}>
        <h3 className={styles.exerciseName}>{exercise.name}</h3>
        <div className={styles.exerciseMeta}>
          <span className={styles.badgeSets}>{setsLabel}</span>
          <span className={styles.badgeCategory}>{exercise.category}</span>
          {exercise.intimidationLevel && (
            <span className={styles.badgeIntimidation}>
              {exercise.intimidationLevel.split('.')[0]}
            </span>
          )}
        </div>
      </div>

      <div className={styles.exerciseBody}>
        <p className={styles.sectionLabel}>Setup</p>
        <p className={styles.exerciseText}>{exercise.setup}</p>

        <p className={styles.sectionLabel}>Movement</p>
        <p className={styles.exerciseText}>{exercise.movement}</p>

        {exercise.cues && exercise.cues.length > 0 && (
          <>
            <p className={styles.sectionLabel}>Cues</p>
            <ul className={styles.cueList}>
              {exercise.cues.map((c) => (
                <li key={c} className={styles.cueItem}>{c}</li>
              ))}
            </ul>
          </>
        )}
      </div>

      <button
        className={styles.howToToggle}
        onClick={() => setHowToOpen((v) => !v)}
      >
        {howToOpen ? '▾ Hide details' : '▸ Common mistakes & tips'}
      </button>

      {howToOpen && (
        <div className={styles.howToBody}>
          {exercise.mistakes && exercise.mistakes.length > 0 && (
            <>
              <p className={styles.sectionLabel} style={{ marginTop: 0 }}>
                Mistakes to avoid
              </p>
              <ul className={styles.mistakeList}>
                {exercise.mistakes.map((m) => (
                  <li key={m} className={styles.mistakeItem}>{m}</li>
                ))}
              </ul>
            </>
          )}
          {exercise.progressions && exercise.progressions.length > 0 && (
            <>
              <p className={styles.sectionLabel}>Progression</p>
              <p className={styles.exerciseText}>{exercise.progressions[0]}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function RestTimer({ seconds, nextExercise, onDone, onSkip }) {
  const [remaining, setRemaining] = useState(seconds);
  const intervalRef = useRef(null);

  useEffect(() => {
    setRemaining(seconds);
    intervalRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(intervalRef.current);
          onDone();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [seconds, onDone]);

  const fraction = remaining / seconds;
  const offset = CIRCLE_C * (1 - fraction);

  return (
    <div className={styles.restOverlay}>
      <p className={styles.restLabel}>Rest</p>
      <div className={styles.timerRing}>
        <svg viewBox="0 0 160 160">
          <circle cx="80" cy="80" r={CIRCLE_R} className={styles.timerTrack} />
          <circle
            cx="80"
            cy="80"
            r={CIRCLE_R}
            className={styles.timerFill}
            strokeDasharray={CIRCLE_C}
            strokeDashoffset={offset}
          />
        </svg>
        <span className={styles.timerText}>{remaining}</span>
      </div>
      {nextExercise && (
        <>
          <p className={styles.restNextLabel}>Up next</p>
          <p className={styles.restExerciseName}>{nextExercise.name}</p>
        </>
      )}
      <button className={styles.btnSkipRest} onClick={onSkip} style={{ marginTop: '1.5rem' }}>
        Skip rest
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────
// Phase: Journal
// ─────────────────────────────────────────────

// Shown on the finish screen, picked at random per session.
const FINISH_MESSAGES = [
  'Cool down and catch your breath!',
  'Great work, get some water!',
];

function JournalPhase({ onSaved, onBack, journalText, setJournalText }) {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);

  const handleSave = useCallback(async () => {
    const text = journalText.trim();
    if (!text || !user) { onBack(); return; }
    setSaving(true);
    try {
      const { error } = await supabase.from('journal_entries').insert({
        user_id: user.id,
        date: localDateStr(),
        prompt: "What's one thing that felt different today than last session?",
        entry: text,
        created_at: new Date().toISOString(),
      });
      if (error) console.error('Journal save failed:', error);
      else await onSaved(text);
    } catch (err) {
      console.error('Journal save failed:', err);
    } finally {
      setSaving(false);
    }
    onBack();
  }, [journalText, user, onSaved, onBack]);

  return (
    <div className={styles.bodyInner}>
      <div className={styles.journalCard}>
        <p className={styles.journalPrompt}>
          What's one thing that felt different today than last session?
        </p>
        <p className={styles.journalHint}>
          Even small observations build awareness over time. One sentence is enough.
        </p>
        <textarea
          className={styles.journalTextarea}
          placeholder="Today I noticed..."
          value={journalText}
          onChange={(e) => setJournalText(e.target.value)}
        />
      </div>
      <div className={styles.footer} style={{ border: 'none', padding: '1rem 0 0' }}>
        <button className={styles.btnSecondary} onClick={onBack}>
          Back
        </button>
        <button
          className={styles.btnPrimary}
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? 'Saving...' : 'Save Entry'}
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Phase: Finish (message + "Hop on" menu)
// ─────────────────────────────────────────────

function FinishPhase({ message, menuOpen, onToggleMenu, choices, saveError, leavePrompt }) {
  return (
    <div className={styles.bodyInner}>
      <div className={styles.finishCard}>
        <p className={styles.finishMessage}>{message}</p>
        <button
          className={styles.btnPrimary}
          onClick={onToggleMenu}
          aria-expanded={menuOpen}
        >
          Hop on
        </button>
        {menuOpen && leavePrompt && (
          <div className={styles.finishMenu} role="group" aria-labelledby="leave-prompt-text">
            <p id="leave-prompt-text" className={styles.finishPromptText}>{leavePrompt.text}</p>
            <button
              className={`${styles.finishMenuItem} ${styles.finishMenuClose}`}
              onClick={leavePrompt.onStay}
              autoFocus
            >
              Stay
            </button>
            <button className={styles.finishMenuItem} onClick={leavePrompt.onSkip}>
              Skip
            </button>
          </div>
        )}
        {menuOpen && !leavePrompt && (
          <div className={styles.finishMenu} role="menu">
            {choices.map((c) => (
              <button
                key={c.key}
                role="menuitem"
                className={c.secondary ? `${styles.finishMenuItem} ${styles.finishMenuClose}` : styles.finishMenuItem}
                onClick={c.onClick}
                disabled={c.disabled}
              >
                {c.label}
                {c.disabled ? ' (done)' : ''}
              </button>
            ))}
          </div>
        )}
        {saveError && <p className={styles.finishError}>{saveError}</p>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Phase: Mind Game
// ─────────────────────────────────────────────

function MindGamePhase({ preferences, onBack, onOpenSharpen }) {
  const prefs = (preferences || []).filter((p) => p !== 'No mind games' && p !== 'Crossword');

  return (
    <div className={styles.bodyInner}>
      <div className={styles.mindCard}>
        <div className={styles.mindEmoji}>🧩</div>
        <h3 className={styles.mindTitle}>Sharpen your mind</h3>
        <p className={styles.mindSub}>
          Round out your session with a quick cognitive puzzle. Sharpen has
          Sudoku, word, memory, and logic games. Five to ten minutes keeps
          your focus as fit as the rest of you.
        </p>
        {prefs.length > 0 && (
          <div className={styles.mindPrefs}>
            {prefs.map((p) => (
              <span key={p} className={styles.mindPrefChip}>{p}</span>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className={styles.btnSecondary} onClick={onBack}>
            Back
          </button>
          <button className={styles.btnPrimary} onClick={onOpenSharpen}>
            Open Sharpen
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Main SessionPlayer
// ─────────────────────────────────────────────

export default function SessionPlayer({ open, session, sessionMins, isImpromptu, ratedSessionId, onClose, onSaved, onRequestRating }) {
  const { user, profile, fitnessProfile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const intensityLevel = profile?.intensity_level ?? 2;
  const noMindGames = fitnessProfile?.mind_games?.includes('No mind games') ?? false;
  const mindGamePrefs = fitnessProfile?.mind_games || [];

  // All exercises flattened in order
  const allExercises = session
    ? [...(session.warmup || []), ...(session.main || [])]
    : [];

  // Block labels for each exercise index
  const blockLabels = [];
  if (session) {
    const wLen = session.warmup?.length || 0;
    const mLen = session.main?.length || 0;
    for (let i = 0; i < wLen; i++) blockLabels.push('Warm-up');
    for (let i = 0; i < mLen; i++) blockLabels.push('Main');
  }

  const total = allExercises.length;

  // State
  const [phase, setPhase] = useState('workout'); // workout | rest | finish | journal | mind
  const [exIndex, setExIndex] = useState(0);
  const [journalText, setJournalText] = useState('');
  const [showExerciseLog, setShowExerciseLog] = useState(false);
  const [finishMessage, setFinishMessage] = useState(FINISH_MESSAGES[0]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [leavePromptOpen, setLeavePromptOpen] = useState(false);
  const [journalSaved, setJournalSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const sessionIdRef = useRef(localDateStr() + '-' + Date.now());

  // The completed workout_logs row. Written once, when the finish screen is
  // up and the last exercise's log modal has closed (or on the first menu tap
  // if that automatic save failed). Rating and journal update this same row.
  const workoutRowRef = useRef(null);      // id once written
  const savingRef = useRef(null);          // in-flight save promise
  const autoSaveTriedRef = useRef(false);  // automatic save runs once per session
  const closeAnywayRef = useRef(false);    // second Close tap after a failed save
  const latestRef = useRef({});
  latestRef.current = { user, profile, sessionMins, isImpromptu, allExercises, refreshProfile, onSaved };

  // Reset on open + wake lock
  useEffect(() => {
    if (open) {
      setPhase('workout');
      setExIndex(0);
      setJournalText('');
      setShowExerciseLog(false);
      setFinishMessage(FINISH_MESSAGES[Math.floor(Math.random() * FINISH_MESSAGES.length)]);
      setMenuOpen(false);
      setJournalSaved(false);
      setSaveError('');
      workoutRowRef.current = null;
      savingRef.current = null;
      autoSaveTriedRef.current = false;
      closeAnywayRef.current = false;
      sessionIdRef.current = localDateStr() + '-' + Date.now();
      requestWakeLock();
    }
    return () => { releaseWakeLock(); };
  }, [open]);

  const currentEx = allExercises[exIndex] || null;
  const nextEx = allExercises[exIndex + 1] || null;
  const progress = total > 0 ? ((exIndex + 1) / total) * 100 : 0;
  const currentBlock = blockLabels[exIndex] || '';

  const goNext = useCallback(() => {
    if (exIndex < total - 1) {
      // Show rest timer between exercises
      setPhase('rest');
      setShowExerciseLog(true);
    } else {
      // Last exercise done: offer the log modal for it, over the finish screen
      setShowExerciseLog(true);
      setPhase('finish');
    }
  }, [exIndex, total]);

  const handleRestDone = useCallback(() => {
    setExIndex((i) => i + 1);
    setPhase('workout');
  }, []);

  const handleRestSkip = useCallback(() => {
    setExIndex((i) => i + 1);
    setPhase('workout');
  }, []);

  const goPrev = useCallback(() => {
    if (exIndex > 0) {
      setExIndex((i) => i - 1);
      setPhase('workout');
    }
  }, [exIndex]);

  // Writes the completed workout row if it is not written yet. Resolves true
  // when a row exists (or there is nothing to save), false if the save failed.
  const ensureWorkoutSaved = useCallback(() => {
    if (workoutRowRef.current) return Promise.resolve(true);
    if (savingRef.current) return savingRef.current;
    const ctx = latestRef.current;
    if (!ctx.user) return Promise.resolve(true);
    const run = (async () => {
      const { id, error } = await insertCompletedWorkout({
        userId: ctx.user.id,
        sessionMins: ctx.sessionMins,
        isImpromptu: ctx.isImpromptu,
        exerciseObjects: ctx.allExercises,
        sessionId: sessionIdRef.current,
      });
      if (error || !id) {
        console.error('[SessionPlayer] workout save failed:', error);
        return false;
      }
      workoutRowRef.current = id;
      setSaveError('');
      // Notification tags describe a completed workout, so they fire here
      // rather than waiting for a rating the user may never give.
      const totalSessions = (ctx.profile?.total_sessions || 0) + 1;
      sendTag('last_session', localDateStr());
      sendTag('total_sessions', String(totalSessions));
      sendTag('session_completed_today', 'true');
      ctx.onSaved?.();
      ctx.refreshProfile?.();
      return true;
    })().finally(() => { savingRef.current = null; });
    savingRef.current = run;
    return run;
  }, []);

  // Finish screen is up and the last exercise's log modal is closed: save.
  useEffect(() => {
    if (!open || phase !== 'finish' || showExerciseLog || autoSaveTriedRef.current) return;
    autoSaveTriedRef.current = true;
    releaseWakeLock();
    ensureWorkoutSaved().then((ok) => {
      if (!ok) setSaveError("We couldn't save your workout yet. We'll try again when you pick an option.");
    });
  }, [open, phase, showExerciseLog, ensureWorkoutSaved]);

  // Every menu choice saves first (a no-op once the row exists). A failed save
  // does not trap the user: the choice still opens, the next tap retries, and
  // the rating screen inserts the full row itself if none was written.
  const withSave = useCallback(async (action) => {
    await ensureWorkoutSaved();
    action();
  }, [ensureWorkoutSaved]);

  const openSharpen = useCallback(() => withSave(() => setPhase('mind')), [withSave]);
  const openJournal = useCallback(() => withSave(() => setPhase('journal')), [withSave]);
  const openRating = useCallback(() => withSave(() => {
    // Ratings update the workout row, so there has to be one.
    if (!workoutRowRef.current) {
      setSaveError("We couldn't save your workout, so feedback can't be added yet. Check your connection and try again.");
      return;
    }
    onRequestRating?.({
      sessionMins,
      isImpromptu: isImpromptu || false,
      exerciseObjects: allExercises,
      sessionId: sessionIdRef.current,
      workoutLogId: workoutRowRef.current,
    });
  }), [withSave, onRequestRating, sessionMins, isImpromptu, allExercises]);

  const handleClose = useCallback(async () => {
    const ok = await ensureWorkoutSaved();
    if (ok || closeAnywayRef.current) {
      onClose();
      return;
    }
    closeAnywayRef.current = true;
    setSaveError("We couldn't save your workout. Tap Close again to leave without saving.");
  }, [ensureWorkoutSaved, onClose]);

  // Sharpen opens inside the app, not in a new tab: an installed home-screen
  // app cannot reliably open a new tab, and a fresh page load of /sharpen
  // bounces to the dashboard while the session restores. The workout row is
  // written before leaving; if it is not, stay and say so. Leaving closes the
  // session, and the browser or phone back gesture returns to where the user
  // started (the dashboard).
  const openSharpenPage = useCallback(async () => {
    const ok = await ensureWorkoutSaved();
    if (!ok) {
      setSaveError("We couldn't save your workout yet. Check your connection and try again.");
      setPhase('finish');
      setMenuOpen(true);
      return;
    }
    navigate('/sharpen');
    onClose();
  }, [ensureWorkoutSaved, navigate, onClose]);

  const backToMenu = useCallback(() => {
    setLeavePromptOpen(false);
    setPhase('finish');
    setMenuOpen(true);
  }, []);

  // Journal text goes on the workout row; the journal_entries insert is done
  // by JournalPhase.
  const handleJournalSaved = useCallback(async (text) => {
    setJournalSaved(true);
    const id = workoutRowRef.current;
    const { error } = id
      ? await updateWorkoutRow(id, { journal_entry: text })
      : { error: new Error('No workout row to update') };
    if (error) {
      console.error('[SessionPlayer] journal on workout row failed:', error);
      setSaveError("Your journal entry was saved, but we couldn't add it to your workout.");
    }
  }, []);

  const rated = ratedSessionId != null && ratedSessionId === sessionIdRef.current;
  // Sharpen leaves the session screen, so ask first if feedback or the journal
  // is still undone. Nothing undone: go straight on.
  const undone = [!rated && 'workout feedback', !journalSaved && 'a journal entry'].filter(Boolean);
  const leavePrompt = leavePromptOpen && undone.length > 0
    ? {
        text: `You haven't added ${undone.join(' or ')} yet. Skip ${undone.length > 1 ? 'them' : 'it'}?`,
        onStay: () => setLeavePromptOpen(false),
        onSkip: () => { setLeavePromptOpen(false); openSharpen(); },
      }
    : null;
  const onSharpenTap = () => {
    if (undone.length > 0) setLeavePromptOpen(true);
    else openSharpen();
  };
  const menuChoices = [
    { key: 'journal', label: 'Journal', onClick: openJournal, disabled: journalSaved },
    { key: 'feedback', label: 'Log workout feedback', onClick: openRating, disabled: rated },
    ...(noMindGames ? [] : [{ key: 'sharpen', label: 'Sharpen', onClick: onSharpenTap }]),
    { key: 'close', label: 'Close', onClick: handleClose, secondary: true },
  ];

  if (!open || !session) return null;

  const phaseTitle =
    phase === 'rest'
      ? 'Rest'
      : phase === 'finish'
        ? 'Workout complete'
        : phase === 'journal'
          ? 'Journal'
          : phase === 'mind'
            ? 'Sharpen'
            : `Exercise ${exIndex + 1} of ${total}`;
  const afterWorkout = phase === 'finish' || phase === 'journal' || phase === 'mind';

  return (
    <div className={styles.overlay}>
      <div className={styles.progressBar}>
        <div
          className={styles.progressFill}
          style={{
            width: afterWorkout ? '100%' : `${progress}%`,
          }}
        />
      </div>

      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.phaseLabel}>
            {phase === 'workout' || phase === 'rest' ? 'Workout' : phase === 'journal' ? 'Reflect' : phase === 'mind' ? 'Mind' : 'Done'}
          </span>
          <h2 className={styles.headerTitle}>{phaseTitle}</h2>
        </div>
        {/* Once the workout is finished it is saved; the menu's Close replaces this. */}
        {!afterWorkout && (
          <button
            className={styles.btnExit}
            onClick={() => {
              if (confirm('End session early? Your progress so far won\'t be saved.')) {
                onClose();
              }
            }}
          >
            End Session
          </button>
        )}
      </div>

      <div className={styles.body}>
        {/* ── Workout phase ── */}
        {phase === 'workout' && currentEx && (
          <div className={styles.bodyInner}>
            {/* Show block label when transitioning */}
            {(exIndex === 0 ||
              blockLabels[exIndex] !== blockLabels[exIndex - 1]) && (
              <div className={styles.blockLabel}>{currentBlock}</div>
            )}
            <ExerciseView
              exercise={currentEx}
              intensityLevel={intensityLevel}
              onDone={goNext}
            />
          </div>
        )}

        {/* ── Rest phase ── */}
        {phase === 'rest' && currentEx && (
          <RestTimer
            seconds={currentEx.restSeconds || 60}
            nextExercise={nextEx}
            onDone={handleRestDone}
            onSkip={handleRestSkip}
          />
        )}

        {/* ── Finish screen: message + "Hop on" menu ── */}
        {phase === 'finish' && (
          <FinishPhase
            message={finishMessage}
            menuOpen={menuOpen}
            onToggleMenu={() => setMenuOpen((v) => !v)}
            choices={menuChoices}
            saveError={saveError}
            leavePrompt={leavePrompt}
          />
        )}

        {/* ── Journal ── */}
        {phase === 'journal' && (
          <JournalPhase
            onSaved={handleJournalSaved}
            onBack={backToMenu}
            journalText={journalText}
            setJournalText={setJournalText}
          />
        )}

        {/* ── Sharpen ── */}
        {phase === 'mind' && (
          <MindGamePhase preferences={mindGamePrefs} onBack={backToMenu} onOpenSharpen={openSharpenPage} />
        )}
      </div>

      {/* ── Footer nav (workout phase only) ── */}
      {phase === 'workout' && (
        <div className={styles.footer}>
          <button
            className={styles.btnSecondary}
            onClick={goPrev}
            disabled={exIndex === 0}
          >
            ← Previous
          </button>
          <button className={styles.btnPrimary} onClick={goNext}>
            {exIndex === total - 1
              ? 'Finish Workout →'
              : 'Done. Next Exercise →'}
          </button>
        </div>
      )}

      {/* ── Exercise log modal (overlays rest timer) ── */}
      <ExerciseLogModal
        open={showExerciseLog}
        onClose={() => setShowExerciseLog(false)}
        exercise={currentEx}
        userId={user?.id}
        sessionId={sessionIdRef.current}
        onSaved={() => setShowExerciseLog(false)}
      />
    </div>
  );
}
