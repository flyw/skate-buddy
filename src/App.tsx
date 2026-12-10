import { CurriculumView } from './components/curriculum/CurriculumView';
import { TodayHomeView } from './components/home/TodayHomeView';
import { BottomNav } from './components/layout/BottomNav';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';
import { ProfileView } from './components/profile/ProfileView';
import { PrepToolkitView } from './components/toolkit/PrepToolkitView';
import { FloatingTimerBar } from './components/training/FloatingTimerBar';
import { GuidedSessionView } from './components/training/GuidedSessionView';
import { FloatingCoachOrb } from './components/ui/FloatingCoachOrb';
import { Toast } from './components/ui/Toast';
import { SkatingProvider, useSkatingStore } from './store/useSkatingStore';

function AppShell() {
  const { state, activeTab, isSessionOpen, isTimerVisible } = useSkatingStore();

  return (
    <div className="min-h-screen bg-[#E5E5EA] flex justify-center">
      {/* Centered App Viewport Shell (edge-to-edge on mobile, 440px App frame on desktop) */}
      <div className="w-full max-w-[440px] min-h-screen bg-[#F2F2F7] relative shadow-[0_0_50px_rgba(15,23,42,0.08)] flex flex-col">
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

        {!isSessionOpen && <FloatingTimerBar />}
        <FloatingCoachOrb />
        <Toast />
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
