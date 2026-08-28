import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import styles from './Legal.module.css';

// Plain-language legal pages for the free beta. Shared shell; the two
// exports below hold the actual text. Written for humans, reviewed by a
// human — keep edits in that voice.

function LegalShell({ title, children }) {
  // SPA route changes keep the old scroll position; these pages are reached
  // from the footer, so without this they'd open scrolled to the bottom.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <h1 className={styles.heroTitle}>{title}</h1>
        <p className={styles.effective}>Last updated: August 28, 2026</p>
      </section>
      <div className={styles.container}>
        <Link to="/" className={styles.backLink}>← Back to home</Link>
        {children}
      </div>
    </div>
  );
}

export function Privacy() {
  return (
    <LegalShell title="Privacy">
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>The short version.</h2>
        <p className={styles.body}>
          VelaFit is a small app in free early access. We collect the minimum
          we need to run it for you: your email, your fitness preferences, and
          the activity you log. We don&apos;t sell your data, we don&apos;t run
          ads, and we don&apos;t share it with anyone except the services that
          keep the app running.
        </p>
      </section>

      <hr className={styles.divider} />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>What we collect.</h2>
        <ul className={styles.list}>
          <li>
            <strong>Your account.</strong> Your email address and password.
            The password is handled by our authentication provider and stored
            in hashed form. We never see it.
          </li>
          <li>
            <strong>Your setup.</strong> The answers you give during
            onboarding and in Settings: equipment, training days, session
            lengths, check-in time, and any optional details you choose to
            add.
          </li>
          <li>
            <strong>What you log.</strong> Workouts, walks and activities,
            streaks, journal entries, and mind-game results. This is the point
            of the app, and it only exists so we can show it back to you.
          </li>
          <li>
            <strong>Feedback.</strong> Anything you send through the feedback
            form, with your account attached if you&apos;re signed in, or an
            optional reply-to email if you&apos;re not.
          </li>
          <li>
            <strong>Notifications.</strong> If you turn on workout reminders,
            a push token for your device so we can deliver them.
          </li>
          <li>
            <strong>Basic usage.</strong> Anonymous page-view analytics (which
            pages get visited, roughly from where). No advertising trackers,
            no cross-site tracking.
          </li>
        </ul>
      </section>

      <hr className={styles.divider} />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>What we do with it.</h2>
        <p className={styles.body}>
          We use your data to run VelaFit: build your plan, generate sessions,
          show your history and streaks, send the reminders you asked for,
          reply to your feedback, and fix bugs. That&apos;s the whole list.
        </p>
        <p className={styles.body}>
          Your journal entries and logs are protected so that only your
          account can read them through the app. As a small team we can
          technically access the database that stores them. We only do that
          to fix a problem, never to browse.
        </p>
      </section>

      <hr className={styles.divider} />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Who else touches it.</h2>
        <p className={styles.body}>
          VelaFit runs on a few service providers, and your data passes
          through them the same way it would for almost any app:
        </p>
        <ul className={styles.list}>
          <li><strong>Supabase</strong>: our database and sign-in system.</li>
          <li><strong>Vercel</strong>: hosts the app and provides the anonymous analytics.</li>
          <li><strong>OneSignal</strong>: delivers push notifications, if you enable them.</li>
          <li><strong>Resend</strong>: emails your feedback to our support inbox.</li>
        </ul>
        <p className={styles.body}>
          These providers process data on our behalf to run the service. We
          don&apos;t sell your data or share it with advertisers, full stop.
        </p>
      </section>

      <hr className={styles.divider} />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Your choices.</h2>
        <p className={styles.body}>
          You can edit your profile and schedule any time in Settings, and
          turn notifications off in your device or browser settings. If you
          want your account and everything attached to it deleted, tell us:
          use the Contact / Feedback link or email{' '}
          <a href="mailto:support@velafit.app">support@velafit.app</a>, and
          we&apos;ll remove it.
        </p>
      </section>

      <hr className={styles.divider} />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Beta honesty.</h2>
        <p className={styles.body}>
          VelaFit is in active development. This policy may change as the app
          does; when it changes in a way that matters, we&apos;ll update the
          date at the top and say so in the app. Questions about any of this
          are welcome at{' '}
          <a href="mailto:support@velafit.app">support@velafit.app</a>.
        </p>
      </section>
    </LegalShell>
  );
}

export function Terms() {
  return (
    <LegalShell title="Terms of Use">
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>The short version.</h2>
        <p className={styles.body}>
          VelaFit is free while in early access. It&apos;s a young app built
          by a small team: we&apos;ll treat you and your data with care, and
          we ask you to treat the app the same way. It offers general fitness
          guidance, not medical advice.
        </p>
      </section>

      <hr className={styles.divider} />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Not medical advice.</h2>
        <p className={styles.body}>
          VelaFit suggests workouts, breathing exercises, and wellness
          activities for generally healthy adults. It is not a doctor, a
          physical therapist, or a substitute for either. Check with a medical
          professional before starting a new exercise program, especially if
          you have a health condition, an injury, or any doubt. Stop any
          exercise that causes pain. You know your body; trust it over an app.
        </p>
        <p className={styles.body}>
          You use VelaFit at your own risk, and you&apos;re responsible for
          exercising within your own limits.
        </p>
      </section>

      <hr className={styles.divider} />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Your account.</h2>
        <ul className={styles.list}>
          <li>You need to be at least 16 to use VelaFit.</li>
          <li>Keep your login to yourself; you&apos;re responsible for what happens on your account.</li>
          <li>Give us a real email. It&apos;s how you recover your account and how we reach you.</li>
        </ul>
      </section>

      <hr className={styles.divider} />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Your data is yours.</h2>
        <p className={styles.body}>
          The workouts, journal entries, and everything else you log belong to
          you. By using the app you give us permission to store and process
          them (that&apos;s what makes the app work), as described in our{' '}
          <Link to="/privacy">Privacy</Link> page. Ask and we&apos;ll delete
          your account and its data.
        </p>
      </section>

      <hr className={styles.divider} />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Beta means beta.</h2>
        <ul className={styles.list}>
          <li>
            The app is free during early access. If paid plans arrive later,
            you&apos;ll see clear pricing before you&apos;re ever charged.
            Nothing starts billing silently.
          </li>
          <li>
            Features may change, break, or disappear as we build. We do our
            best to protect your data, but we can&apos;t promise perfect
            uptime or that nothing will ever be lost. Please don&apos;t keep
            your only copy of something irreplaceable in a beta app.
          </li>
          <li>
            VelaFit is provided as-is, without warranties. To the extent the
            law allows, our liability to you is limited to what you&apos;ve
            paid us, which during the free beta is nothing.
          </li>
        </ul>
      </section>

      <hr className={styles.divider} />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Fair use.</h2>
        <p className={styles.body}>
          Don&apos;t abuse the service: no breaking into other accounts,
          scraping, spamming the feedback form, or using the app to do
          anything illegal. We can suspend accounts that do. If we ever need
          to close the service or your account for another reason, we&apos;ll
          give you notice and a way to get your data.
        </p>
      </section>

      <hr className={styles.divider} />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Changes and contact.</h2>
        <p className={styles.body}>
          If these terms change in a way that matters, we&apos;ll update the
          date at the top and say so in the app. Continuing to use VelaFit
          after that means you accept the updated terms. Questions? Use the
          Contact / Feedback link or email{' '}
          <a href="mailto:support@velafit.app">support@velafit.app</a>.
        </p>
      </section>
    </LegalShell>
  );
}
