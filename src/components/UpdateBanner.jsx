import { useState, useEffect, useRef, useCallback } from 'react';
import { CURRENT_VERSION, fetchDeployedVersion } from '../lib/appVersion';
import styles from './UpdateBanner.module.css';

const CHECK_EVERY_MS = 10 * 60 * 1000;
const MIN_GAP_MS = 30 * 1000; // focus and visibility often fire together

/**
 * Checks for a newer deploy when the app becomes visible, on focus, and every
 * 10 minutes while open. When one exists it shows a small banner; it never
 * reloads by itself, so typed text in a form is never lost. `blocked` holds the
 * banner back during a workout (session or the rating step after it) and shows
 * it as soon as that ends.
 */
export default function UpdateBanner({ blocked }) {
  const [updateReady, setUpdateReady] = useState(false);
  const lastCheck = useRef(0);

  const check = useCallback(async () => {
    const now = Date.now();
    if (now - lastCheck.current < MIN_GAP_MS) return;
    lastCheck.current = now;
    const latest = await fetchDeployedVersion();
    if (latest && latest !== CURRENT_VERSION) setUpdateReady(true);
  }, []);

  useEffect(() => {
    if (!CURRENT_VERSION || CURRENT_VERSION === 'dev') return undefined;
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', check);
    const timer = setInterval(check, CHECK_EVERY_MS);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', check);
      clearInterval(timer);
    };
  }, [check]);

  if (!updateReady || blocked) return null;

  return (
    <button type="button" className={styles.banner} onClick={() => window.location.reload()}>
      New version ready, tap to refresh
    </button>
  );
}
