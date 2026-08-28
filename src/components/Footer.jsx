import { Link } from 'react-router-dom';
import velaImg from '../assets/vela.jpg';
import styles from './Footer.module.css';

export default function Footer({ onFeedback }) {
  return (
    <footer className={styles.footer}>
      <div>
        <div className={styles.logo}>
          <img src={velaImg} alt="Vela" className={styles.avatar} />
          VelaFit
        </div>
        <div className={styles.tagline}>Fitness that fits your life.</div>
      </div>
      <ul className={styles.links}>
        <li><a href="#how">How It Works</a></li>
        <li><a href="#features">Features</a></li>
        <li><a href="#pricing">Pricing</a></li>
        <li><Link to="/about">About</Link></li>
        <li>
          <a
            href="#"
            onClick={(e) => { e.preventDefault(); onFeedback?.(); }}
          >
            Contact / Feedback
          </a>
        </li>
        <li><Link to="/privacy">Privacy</Link></li>
        <li><Link to="/terms">Terms</Link></li>
      </ul>
      <div className={styles.copy}>&copy; 2025 VelaFit. All rights reserved.</div>
    </footer>
  );
}
