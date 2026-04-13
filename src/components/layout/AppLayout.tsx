import type { Route } from '../../hooks/useRouter';
import styles from './AppLayout.module.css';

interface AppLayoutProps {
  children: React.ReactNode;
  currentRoute: Route;
  onNavigate: (route: Route) => void;
}

const navItems: { route: Route; label: string; icon: string }[] = [
  { route: 'dashboard', label: 'Home', icon: '\u2302' },
  { route: 'planner', label: 'Plan', icon: '\u2630' },
  { route: 'record', label: 'Record', icon: '\u25CF' },
  { route: 'log', label: 'Log', icon: '\u2637' },
  { route: 'profile', label: 'Profile', icon: '\u2699' },
];

export function AppLayout({ children, currentRoute, onNavigate }: AppLayoutProps) {
  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <h1 className={styles.logo} onClick={() => onNavigate('dashboard')}>
            <span className={styles.logoAccent}>Fit</span>Track
          </h1>
        </div>
      </header>

      <main className={styles.main}>{children}</main>

      <nav className={styles.nav}>
        {navItems.map(item => (
          <button
            key={item.route}
            className={`${styles.navItem} ${currentRoute === item.route ? styles.navItemActive : ''}`}
            onClick={() => onNavigate(item.route)}
          >
            <span className={styles.navIcon}>{item.icon}</span>
            <span className={styles.navLabel}>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
