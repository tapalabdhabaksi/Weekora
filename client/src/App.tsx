import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { GlassBackdrop, GlassThemeProvider } from './context/GlassThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AccountPage } from './pages/AccountPage';
import { DashboardPage } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { ModeSelectionPage } from './pages/ModeSelectionPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { TripDetailPage } from './pages/TripDetailPage';
import { UnplannedOnboardingPage } from './pages/UnplannedOnboardingPage';
import { hasCompletedOnboarding } from './services/onboardingData';

function RootRoute() {
  return hasCompletedOnboarding() ? (
    <Navigate to="/dashboard" replace />
  ) : (
    <ModeSelectionPage />
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -8 }}
        transition={
          prefersReduced
            ? { duration: 0 }
            : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
        }
      >
        <Routes location={location}>
          <Route path="/" element={<RootRoute />} />
          <Route path="/plan-mode" element={<ModeSelectionPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/unplanned-onboarding" element={<UnplannedOnboardingPage />} />
          <Route path="/landing" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/trips/:tripId" element={<TripDetailPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

export function App() {
  return (
    <GlassThemeProvider>
      <GlassBackdrop />
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AnimatedRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </GlassThemeProvider>
  );
}

export default App;
