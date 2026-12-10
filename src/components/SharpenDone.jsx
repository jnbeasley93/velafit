import styles from './SharpenDone.module.css';

// Leaves Sharpen for the dashboard. An installed home-screen app has no
// browser back button, so every Sharpen screen needs a visible way out.
export default function SharpenDone({ onDone, className = '' }) {
  if (!onDone) return null;
  return (
    <button type="button" className={`${styles.done} ${className}`} onClick={onDone}>
      Done
    </button>
  );
}
