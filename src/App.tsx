import React, { Suspense } from 'react';
import { TodayHomeView } from './components/home/TodayHomeView';
import { BottomNav } from './components/layout/BottomNav';
import { FloatingTimerBar } from './components/training/FloatingTimerBar';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { FloatingCoachOrb } from './components/ui/FloatingCoachOrb';
import { Toast } from './components/ui/Toast';
import { useProgressStore } from './store/ProgressContext';
import { useTimerStore } from './store/TimerContext';
import { SkatingProvider } from './store/useSkatingStore';

const CurriculumView = React.lazy(() =>
  import('./components/curriculum/CurriculumView').then((m) => ({ default: m.CurriculumView }))
);
const OnboardingFlow = React.lazy(() =>
  import('./components/onboarding/OnboardingFlow').then((m) => ({ default: m.OnboardingFlow }))
);
const ProfileView = React.lazy(() =>
  import('./components/profile/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const PrepToolkitView = React.lazy(() =>
  import('./components/toolkit/PrepToolkitView').then((m) => ({ default: m.PrepToolkitView }))
);
const GuidedSessionView = React.lazy(() =>
  import('./components/training/GuidedSessionView').then((m) => ({
    default: m.GuidedSessionView,
  }))
);

function AppShell() {
  const { state, activeTab, isSessionOpen } = useProgressStore();
  const { isTimerVisible } = useTimerStore();

  return (
    <div className="min-h-screen bg-[#E5E5EA] flex justify-center">
      {/* Centered App Viewport Shell (edge-to-edge on mobile, 440px App frame on desktop) */}
      <div className="w-full max-w-[440px] min-h-screen bg-[#F2F2F7] relative shadow-[0_0_50px_rgba(15,23,42,0.08)] flex flex-col">
        <ErrorBoundary>
          <Suspense fallback={<div className="p-6 text-center text-xs text-slate-500">Loading...</div>}>
            {!state.onboardingDone && <OnboardingFlow />}

            {isSessionOpen ? (
              <GuidedSessionView />
            ) : (
              <>
                <main className={`flex-1 px-4 pt-safe ${isTimerVisible ? 'pb-40' : 'pb-24'}`}>
                  {activeTab === 'train' && <TodayHomeView />}
                  {activeTab === 'curriculum' && <CurriculumView />}
                  {activeTab === 'toolkit' && <PrepToolkitView />}
                  {activeTab === 'profile' && <ProfileView />}
                </main>
                <BottomNav />
              </>
            )}
          </Suspense>

          {!isSessionOpen && <FloatingTimerBar />}
          <FloatingCoachOrb />
          <Toast />
        </ErrorBoundary>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <SkatingProvider>
      <AppShell />
    </SkatingProvider>
  );
}
