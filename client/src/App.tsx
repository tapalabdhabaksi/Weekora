import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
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

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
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
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
