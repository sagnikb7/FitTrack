import { Home, CalendarDays, Dumbbell, ClipboardList, User } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Route } from '../../hooks/useRouter';
import styles from './AppLayout.module.css';

interface AppLayoutProps {
  children: React.ReactNode;
  currentRoute: Route;
  onNavigate: (route: Route) => void;
}

const navItems: { route: Route; label: string; icon: LucideIcon }[] = [
  { route: 'dashboard', label: 'Home', icon: Home },
  { route: 'planner', label: 'Plan', icon: CalendarDays },
  { route: 'record', label: 'Record', icon: Dumbbell },
  { route: 'log', label: 'Log', icon: ClipboardList },
  { route: 'profile', label: 'Profile', icon: User },
];

export function AppLayout({ children, currentRoute, onNavigate }: AppLayoutProps) {
  const activeIndex = navItems.findIndex(item => item.route === currentRoute);

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <h1 className={styles.logo} onClick={() => onNavigate('dashboard')}>
            <span className={styles.logoAccent}>Fit</span>Track
          </h1>
        </div>
      </header>

      <main className={styles.main}>
        <div key={currentRoute} className={styles.pageTransition}>
          {children}
        </div>
      </main>

      <nav className={styles.nav}>
        <div
          className={styles.navIndicator}
          style={{
            transform: `translateX(${Math.max(0, activeIndex) * 100}%)`,
            opacity: activeIndex >= 0 ? 1 : 0,
          }}
        />
        {navItems.map(item => (
          <button
            key={item.route}
            className={`${styles.navItem} ${currentRoute === item.route ? styles.navItemActive : ''}`}
            onClick={() => onNavigate(item.route)}
          >
            <item.icon className={styles.navIcon} size={20} strokeWidth={currentRoute === item.route ? 2.5 : 2} />
            <span className={styles.navLabel}>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
