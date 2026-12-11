// VelaFit build April 13
import { useState, useCallback, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import HowItWorks from './components/HowItWorks';
import FeaturesGrid from './components/FeaturesGrid';
import DailyBriefing from './components/DailyBriefing';
import MindJournal from './components/MindJournal';
import NutritionPreview from './components/NutritionPreview';
import Pricing from './components/Pricing';
import WaitlistCTA from './components/WaitlistCTA';
import Footer from './components/Footer';
import PlanBuilderModal from './components/PlanBuilderModal';
import AuthModal from './components/AuthModal';
import OnboardingSurvey from './components/OnboardingSurvey';
import PostWorkoutRating from './components/PostWorkoutRating';
import SessionPlayer from './components/SessionPlayer';
import Settings from './components/Settings';
import WorkoutHistory from './components/WorkoutHistory';
import Dashboard from './components/Dashboard';
import Settle from './components/Settle';
import Sharpen from './components/Sharpen';
import JournalHistory from './components/JournalHistory';
import { QuickSessionFAB, QuickSessionModal } from './components/QuickSession';
import LogActivityModal from './components/LogActivityModal';
import EditScheduleModal from './components/EditScheduleModal';
import InstallPrompt from './components/InstallPrompt';
import FeedbackModal from './components/FeedbackModal';
import UpdateBanner from './components/UpdateBanner';
import About, { AboutSections } from './components/About';
import { Privacy, Terms } from './components/Legal';
import Nutrition from './components/Nutrition';
import Research from './components/Research';
import Learn from './components/Learn';
import { ThemeProvider } from './contexts/ThemeContext';
import { buildSession } from './lib/buildSession';
import { getExercisePreferences } from './lib/progressiveOverload';
import { equipmentForSetting } from './lib/daySettings';
import './App.css';

// Client-side navigation doesn't scroll to URL hashes on its own, so direct
// links like /#pricing (and the /pricing redirect) need this: once the route
// has rendered, scroll to the section the hash names, if it exists.
function ScrollToHash() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView();
  }, [pathname, hash]);
  return null;
}

function getTodayName() {
  return new Date()
    .toLocaleDateString('en-US', { weekday: 'short' })
    .slice(0, 3);
}

// Signed-in-only routes. While auth is still loading `user` is empty even for a
// signed-in person, so redirecting then bounces them to the landing page (and on
// to the dashboard) on every fresh load, such as a tapped notification or a deep
// link. Wait for loading to finish, then decide.
function RequireUser({ user, loading, children }) {
  if (loading) return null;
  return user ? children : <Navigate to="/" replace />;
}

function AppInner() {
  const { user, loading, onboardingCompleted, fitnessProfile, profile, userPlan } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [pendingPlanBuilder, setPendingPlanBuilder] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [ratingData, setRatingData] = useState({ sessionMins: 30, isImpromptu: false, exerciseObjects: [], sessionId: null, workoutLogId: null });
  const [ratedSessionId, setRatedSessionId] = useState(null);
  const [sessionOpen, setSessionOpen] = useState(false);
  const [sessionData, setSessionData] = useState(null);
  const [sessionMins, setSessionMins] = useState(30);
  const [sessionIsImpromptu, setSessionIsImpromptu] = useState(false);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  // Bumped when a session save commits so the Dashboard refetches its logs
  // (mirrors the walk modal's onSaved pattern, lifted to App level because
  // PostWorkoutRating is mounted here).
  const [logsVersion, setLogsVersion] = useState(0);

  // Onboarding is not optional: any signed-in user whose profile says
  // onboarding_completed = false gets the survey, no matter how they arrived
  // (fresh signup, email-confirmation return, or abandoning it last visit).
  // Users who completed it are never re-shown it. Waits for the profile row
  // to load so we never flash the survey at existing users. Render-time state
  // adjustment (same pattern as Navbar) instead of an effect — avoids a
  // cascading re-render; every set is guarded so it settles in one pass.
  if (!user && onboardingOpen) {
    setOnboardingOpen(false);
  }
  if (user && profile && !profile.onboarding_completed && !onboardingOpen) {
    setOnboardingOpen(true);
  }
  if (user && profile?.onboarding_completed && pendingPlanBuilder) {
    // Completed user who clicked "Get Started" before logging in — go
    // straight to the plan builder as before.
    setPendingPlanBuilder(false);
    setModalOpen(true);
  }

  const handleGetStarted = useCallback(() => {
    if (user) {
      if (!onboardingCompleted) {
        setOnboardingOpen(true);
      } else {
        setModalOpen(true);
      }
    } else {
      setPendingPlanBuilder(true);
      setAuthMode('signup');
      setAuthOpen(true);
    }
  }, [user, onboardingCompleted]);

  const handleLogin = useCallback(() => {
    setAuthMode('login');
    setAuthOpen(true);
  }, []);

  const handleAuthClose = useCallback(() => {
    setAuthOpen(false);
    setPendingPlanBuilder(false);
  }, []);

  const handleAuthSuccess = useCallback(() => {
    // The profile-driven effect above decides what opens next: onboarding for
    // incomplete profiles, the plan builder for completed ones.
    setAuthOpen(false);
  }, []);

  const handleOnboardingComplete = useCallback(() => {
    // Onboarding now creates the plan itself, so the user lands directly on
    // the dashboard with today's session ready to start.
    setOnboardingOpen(false);
    setPendingPlanBuilder(false);
  }, []);

  const [quickSessionOpen, setQuickSessionOpen] = useState(false);
  const [logActivityOpen, setLogActivityOpen] = useState(false);
  const [logActivityPrefill, setLogActivityPrefill] = useState(null);
  const [editScheduleOpen, setEditScheduleOpen] = useState(false);

  const openLogActivity = useCallback((prefill = null) => {
    setLogActivityPrefill(prefill);
    setLogActivityOpen(true);
  }, []);

  const handleStartSession = useCallback(async (mins, { impromptu = false, bodyweightOnly = false, daySetting = null } = {}) => {
    console.log('[App] handleStartSession:', { mins, impromptu, bodyweightOnly, daySetting });
    const noMindGames = fitnessProfile?.mind_games?.includes('No mind games') ?? false;
    const intensity = profile?.intensity_level ?? 2;
    // Which setting governs this session's exercise pool: an explicit
    // bodyweight-only toggle wins, then the caller's day setting, then —
    // for scheduled (non-impromptu) starts — today's setting from the plan.
    // Missing setting = full inventory, so pre-feature plans are unchanged.
    const setting = bodyweightOnly
      ? 'bodyweight'
      : daySetting ?? (impromptu ? null : userPlan?.daySettings?.[getTodayName()] ?? null);
    const fp = setting
      ? { ...fitnessProfile, equipment: equipmentForSetting(fitnessProfile?.equipment, setting) }
      : fitnessProfile;
    // Removed exercises are skipped; a failed load just means an unfiltered session.
    const prefs = user ? await getExercisePreferences(user.id) : [];
    const removedIds = new Set(prefs.filter((p) => p.status === 'removed').map((p) => p.exercise_id));
    const session = buildSession(fp, mins, noMindGames, intensity, removedIds);
    setSessionMins(mins);
    setSessionIsImpromptu(impromptu);
    setSessionData(session);
    setSessionOpen(true);
  }, [fitnessProfile, profile, userPlan, user]);

  const handleQuickStart = useCallback(({ minutes, bodyweightOnly }) => {
    console.log('[App] handleQuickStart:', { minutes, bodyweightOnly });
    setQuickSessionOpen(false);
    handleStartSession(minutes, { impromptu: true, bodyweightOnly });
  }, [handleStartSession]);

  return (
    <BrowserRouter>
      <ScrollToHash />
      <Navbar
        onGetStarted={handleGetStarted}
        onLogin={handleLogin}
        onFeedback={() => setFeedbackOpen(true)}
      />
      <Routes>
        <Route
          path="/"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              // Marketing page is a fixed dark-green brand aesthetic — pin it to
              // the light theme so its cream-on-green text stays readable even
              // when the user has dark mode enabled (otherwise --green-deep
              // inverts to light and washes out the cream body text).
              <div data-theme="light">
                <Hero onBuildPlan={handleGetStarted} />
                <HowItWorks />
                <FeaturesGrid />
                <DailyBriefing />
                <MindJournal />
                <NutritionPreview />
                <AboutSections />
                <Pricing onGetStarted={handleGetStarted} />
                <WaitlistCTA onSignUp={handleGetStarted} />
                <Footer onFeedback={() => setFeedbackOpen(true)} />
              </div>
            )
          }
        />
        <Route
          path="/dashboard"
          element={
            <RequireUser user={user} loading={loading}>
              <Dashboard
                onStartSession={handleStartSession}
                onBuildPlan={() => setModalOpen(true)}
                onQuickSession={() => setQuickSessionOpen(true)}
                onLogActivity={() => openLogActivity()}
                onEditSchedule={() => setEditScheduleOpen(true)}
                logsVersion={logsVersion}
              />
            </RequireUser>
          }
        />
        <Route
          path="/settle"
          element={<RequireUser user={user} loading={loading}><Settle /></RequireUser>}
        />
        <Route
          path="/sharpen"
          // Sharpen guards itself: it redirects a signed-out visitor, but never
          // pulls a game's end screen out from under someone mid-visit.
          element={<Sharpen />}
        />
        <Route
          path="/settings"
          element={<Settings onEditSchedule={() => setEditScheduleOpen(true)} />}
        />
        <Route
          path="/history"
          element={<WorkoutHistory onRepeatLog={openLogActivity} />}
        />
        <Route
          path="/journal"
          element={<RequireUser user={user} loading={loading}><JournalHistory /></RequireUser>}
        />
        <Route path="/about" element={<About />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        {/* Direct /pricing links land on the homepage pricing section; the
            logged-in variant of the marketing page lives at /home. */}
        <Route
          path="/pricing"
          element={loading ? null : <Navigate to={user ? '/home#pricing' : '/#pricing'} replace />}
        />
        <Route
          path="/nutrition"
          element={<RequireUser user={user} loading={loading}><Nutrition /></RequireUser>}
        />
        <Route
          path="/research"
          element={<RequireUser user={user} loading={loading}><Research /></RequireUser>}
        />
        <Route
          path="/learn"
          element={<RequireUser user={user} loading={loading}><Learn /></RequireUser>}
        />
        {/* Marketing page accessible even when logged in via direct path */}
        <Route
          path="/home"
          element={
            <div data-theme="light">
              <Hero onBuildPlan={handleGetStarted} />
              <HowItWorks />
              <FeaturesGrid />
              <DailyBriefing />
              <MindJournal />
              <Nutrition />
              <Pricing onGetStarted={handleGetStarted} />
              <WaitlistCTA onSignUp={handleGetStarted} />
              <Footer onFeedback={() => setFeedbackOpen(true)} />
            </div>
          }
        />
      </Routes>
      <UpdateBanner blocked={sessionOpen || ratingOpen} />
      {user && (
        <QuickSessionFAB onClick={() => setQuickSessionOpen(true)} />
      )}
      <LogActivityModal
        open={logActivityOpen}
        onClose={() => setLogActivityOpen(false)}
        prefill={logActivityPrefill}
      />
      <EditScheduleModal
        open={editScheduleOpen}
        onClose={() => setEditScheduleOpen(false)}
      />
      <QuickSessionModal
        open={quickSessionOpen}
        onClose={() => setQuickSessionOpen(false)}
        onStart={handleQuickStart}
      />
      <PlanBuilderModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onStartSession={handleStartSession}
      />
      <SessionPlayer
        open={sessionOpen}
        session={sessionData}
        sessionMins={sessionMins}
        isImpromptu={sessionIsImpromptu}
        ratedSessionId={ratedSessionId}
        onClose={() => { setSessionOpen(false); setSessionIsImpromptu(false); }}
        onSaved={() => setLogsVersion((v) => v + 1)}
        onRequestRating={(data) => {
          console.log('[App] onRequestRating received:', data);
          setRatingData(data);
          setRatingOpen(true);
        }}
      />
      <PostWorkoutRating
        open={ratingOpen}
        onClose={() => setRatingOpen(false)}
        onSaved={() => { setLogsVersion((v) => v + 1); setRatedSessionId(ratingData.sessionId); }}
        exerciseObjects={ratingData.exerciseObjects}
        sessionId={ratingData.sessionId}
        workoutLogId={ratingData.workoutLogId}
      />
      <OnboardingSurvey
        open={onboardingOpen}
        onComplete={handleOnboardingComplete}
        onShowInstallPrompt={() => setShowInstallPrompt(true)}
      />
      <InstallPrompt
        open={showInstallPrompt}
        onClose={() => setShowInstallPrompt(false)}
      />
      <AuthModal
        open={authOpen}
        onClose={handleAuthClose}
        onSuccess={handleAuthSuccess}
        initialMode={authMode}
      />
      <FeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
      />
    </BrowserRouter>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppInner />
        <Analytics />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
