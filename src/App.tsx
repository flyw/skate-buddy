import React, { Suspense } from 'react';
import { TodayHomeView } from './components/home/TodayHomeView';
import { BottomNav } from './components/layout/BottomNav';
import { FloatingTimerBar } from './components/training/FloatingTimerBar';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { Toast } from './components/ui/Toast';
import { useProgressStore } from './store/ProgressContext';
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

  return (
    <div className="fixed inset-0 w-full h-full bg-[#F2F2F7] md:bg-[#E5E5EA] flex justify-center overflow-hidden">
      {/* Centered App Viewport Shell (edge-to-edge on mobile, 480px App frame on desktop) */}
      <div className="w-full md:max-w-[480px] h-full bg-[#F2F2F7] relative md:shadow-[0_0_50px_rgba(15,23,42,0.12)] flex flex-col overflow-hidden">
        <ErrorBoundary>
          <Suspense fallback={<div className="p-6 text-center text-xs text-slate-500">Loading...</div>}>
            {!state.onboardingDone && <OnboardingFlow />}

            {isSessionOpen ? (
              <GuidedSessionView />
            ) : (
              <>
                <main className="flex-1 min-h-0 overflow-y-auto app-scroll-area px-4 pb-6">
                  {activeTab === 'train' && <TodayHomeView />}
                  {activeTab === 'curriculum' && <CurriculumView />}
                  {activeTab === 'toolkit' && <PrepToolkitView />}
                  {activeTab === 'profile' && <ProfileView />}
                </main>
                <FloatingTimerBar />
                <BottomNav />
              </>
            )}
          </Suspense>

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
