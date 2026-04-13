import { AppProvider, useApp } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useRouter } from './hooks/useRouter';
import { AppLayout } from './components/layout/AppLayout';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import WeeklyPlanner from './pages/WeeklyPlanner';
import Presets from './pages/Presets';
import RecordWorkout from './pages/RecordWorkout';
import WorkoutLog from './pages/WorkoutLog';
import LogDetail from './pages/LogDetail';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import Onboarding from './pages/auth/Onboarding';

function AuthGate() {
  const { route, params, navigate } = useRouter();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  if (authLoading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        fontFamily: 'var(--font-body)',
        color: 'var(--color-text-secondary)',
      }}>
        Loading...
      </div>
    );
  }

  if (!isAuthenticated) {
    switch (route) {
      case 'register':
        return <Register navigate={navigate} />;
      case 'forgot-password':
        return <ForgotPassword navigate={navigate} />;
      case 'reset-password':
        return <ResetPassword navigate={navigate} params={params} />;
      default:
        return <Login navigate={navigate} />;
    }
  }

  if (!user?.onboardingComplete) {
    return <Onboarding />;
  }

  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}

function AppRouter() {
  const { route, params, navigate } = useRouter();
  const { loading } = useApp();

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        fontFamily: 'var(--font-body)',
        color: 'var(--color-text-secondary)',
      }}>
        Loading...
      </div>
    );
  }

  const renderPage = () => {
    switch (route) {
      case 'profile':
        return <Profile navigate={navigate} />;
      case 'planner':
        return <WeeklyPlanner navigate={navigate} params={params} />;
      case 'presets':
        return <Presets navigate={navigate} />;
      case 'record':
        return <RecordWorkout navigate={navigate} />;
      case 'log':
        return <WorkoutLog navigate={navigate} />;
      case 'log-detail':
        return <LogDetail navigate={navigate} params={params} />;
      case 'dashboard':
      default:
        return <Dashboard navigate={navigate} />;
    }
  };

  return (
    <AppLayout currentRoute={route} onNavigate={navigate}>
      {renderPage()}
    </AppLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}
