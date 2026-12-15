import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CurriculumView } from '../components/curriculum/CurriculumView';
import { TodayHomeView } from '../components/home/TodayHomeView';
import { OnboardingFlow } from '../components/onboarding/OnboardingFlow';
import { ProfileView } from '../components/profile/ProfileView';
import { GuidedSessionView } from '../components/training/GuidedSessionView';
import { PoseAnalyzer } from '../components/training/PoseAnalyzer';
import { StepLearn } from '../components/training/StepLearn';
import { StepPrep } from '../components/training/StepPrep';
import { StepReview } from '../components/training/StepReview';
import { BottomSheet } from '../components/ui/BottomSheet';
import { ErrorBoundary } from '../components/ui/ErrorBoundary';
import { getLessonModules } from '../data/lessonModules';
import { getL1Modules, getLessons } from '../data/localizedData';
import { SkatingProvider, useProgressStore } from '../store/useSkatingStore';
import { DEFAULT_STATE, STORAGE_KEY } from '../utils/storage';

function renderWithStore(ui: React.ReactNode) {
  return render(<SkatingProvider>{ui}</SkatingProvider>);
}

describe('UI components & key user flows', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '';
  });

  it('BottomSheet renders accessible dialog and closes on Escape', () => {
    const onClose = vi.fn();
    renderWithStore(
      <BottomSheet open={true} onClose={onClose} title="Test Sheet">
        <div>Sheet Content</div>
      </BottomSheet>
    );
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('ErrorBoundary catches render errors and recovers on Retry', () => {
    let shouldThrow = true;
    function Buggy() {
      if (shouldThrow) throw new Error('Boom');
      return <div>Recovered</div>;
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary fallbackTitle="Error" fallbackAction="Retry">
        <Buggy />
      </ErrorBoundary>
    );
    expect(screen.getByText('Error')).toBeInTheDocument();
    shouldThrow = false;
    fireEvent.click(screen.getByText('Retry'));
    expect(screen.getByText('Recovered')).toBeInTheDocument();
    spy.mockRestore();
  });

  it('OnboardingFlow has 3 steps without API Key wall and saves child profile', () => {
    function Probe() {
      const { state } = useProgressStore();
      return (
        <div>
          <span data-testid="done">{String(state.onboardingDone)}</span>
          <span data-testid="child">{state.childProfile?.name}</span>
          {!state.onboardingDone && <OnboardingFlow />}
        </div>
      );
    }
    renderWithStore(<Probe />);
    expect(screen.getByTestId('onboarding-root').className).toContain('h-[100dvh]');
    expect(screen.getByTestId('onboarding-root').className).toContain('overflow-hidden');
    expect(screen.getByTestId('onboarding-footer').className).toContain('shrink-0');
    fireEvent.change(screen.getByPlaceholderText(/Leo|乐乐/), { target: { value: 'Mia' } });
    // Step 0 -> Step 1 -> Step 2 (no API key step!)
    fireEvent.click(screen.getByText(/Next|下一步/));
    fireEvent.click(screen.getByText(/Next|下一步/));
    expect(screen.queryByPlaceholderText(/AIza/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByText(/Start Lesson 1|进入第 1 课/));
    expect(screen.getByTestId('done')).toHaveTextContent('true');
    expect(screen.getByTestId('child')).toHaveTextContent('Mia');
  });

  it('TodayHomeView opens the exact clicked drill module index', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_STATE, onboardingDone: true, currentLessonId: 1 })
    );
    function Probe() {
      const { isSessionOpen, activeModuleIdx } = useProgressStore();
      return (
        <div>
          <span data-testid="session">{String(isSessionOpen)}</span>
          <span data-testid="mod">{activeModuleIdx}</span>
          <TodayHomeView />
        </div>
      );
    }
    renderWithStore(<Probe />);
    // Click the 3rd drill item in Lesson 1
    fireEvent.click(screen.getByText(/Module 3|模块 3/));
    expect(screen.getByTestId('session')).toHaveTextContent('true');
    expect(screen.getByTestId('mod')).toHaveTextContent('2');
  });

  it('StepPrep opens warmup guide inline without exiting training session', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_STATE, onboardingDone: true, currentLessonId: 1 })
    );
    function Probe() {
      const { isSessionOpen, openSession } = useProgressStore();
      return (
        <div>
          <button type="button" onClick={() => openSession('prep')}>
            open
          </button>
          <span data-testid="session">{String(isSessionOpen)}</span>
          <StepPrep />
        </div>
      );
    }
    renderWithStore(<Probe />);
    fireEvent.click(screen.getByText('open'));
    expect(screen.getByTestId('session')).toHaveTextContent('true');
    fireEvent.click(screen.getByText(/Watch 5-Min Warmup Video|观看 5 分钟热身跟练视频/));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByTestId('session')).toHaveTextContent('true');
  });

  it('getLessonModules returns unified modules for Lesson 1 and Lesson 2+', () => {
    const lessons = getLessons('en');
    const l1Modules = getL1Modules('en');
    const m1 = getLessonModules(lessons[0], l1Modules, 'en');
    expect(m1).toHaveLength(5);
    expect(m1[1].microTool).toBe('hold30s');
    expect(m1[3].microTool).toBe('lift20');
    expect(m1[0].checkpoints.length).toBeGreaterThan(0);

    const m2 = getLessonModules(lessons[1], l1Modules, 'en');
    expect(m2).toHaveLength(lessons[1].drills.length);
    expect(m2[0].checkpoints.length).toBeGreaterThan(0);
  });

  it('TodayHomeView removes 2x2 quick-jump grid and shows single primary CTA', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_STATE, onboardingDone: true, currentLessonId: 1 })
    );
    renderWithStore(<TodayHomeView />);
    expect(screen.queryByText(/Motion Demo|动作演示/)).not.toBeInTheDocument();
    expect(screen.queryByText(/AI Camera|AI 镜头分析/)).not.toBeInTheDocument();
    expect(screen.getByText(/Start Training|开始今日训练/)).toBeInTheDocument();
  });

  it('CurriculumView opens preview sheet before entering session', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_STATE, onboardingDone: true, currentLessonId: 1 })
    );
    function Probe() {
      const { isSessionOpen, currentLesson } = useProgressStore();
      return (
        <div>
          <span data-testid="session">{String(isSessionOpen)}</span>
          <span data-testid="lesson">{currentLesson.id}</span>
          <CurriculumView />
        </div>
      );
    }
    renderWithStore(<Probe />);
    fireEvent.click(screen.getByText(/Penguin Walk|硬地企鹅步/));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByTestId('session')).toHaveTextContent('false');
    fireEvent.click(screen.getByText(/Start This Lesson|开始学习本课/));
    expect(screen.getByTestId('session')).toHaveTextContent('true');
    expect(screen.getByTestId('lesson')).toHaveTextContent('2');
  });

  it('GuidedSessionView single-tier CTA marks module done and advances; StepLearn opens Cues sheet', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_STATE, onboardingDone: true, currentLessonId: 1 })
    );
    function Probe() {
      const { state, activeModuleIdx, openSession } = useProgressStore();
      return (
        <div>
          <button type="button" onClick={() => openSession('learn', 0)}>
            enter-learn
          </button>
          <span data-testid="mod">{activeModuleIdx}</span>
          <span data-testid="done-count">{(state.completedDrills[1] || []).length}</span>
          <GuidedSessionView />
        </div>
      );
    }
    renderWithStore(<Probe />);
    fireEvent.click(screen.getByText('enter-learn'));
    fireEvent.click(screen.getByText(/Complete & Next|完成并练下一个/));
    expect(screen.getByTestId('done-count')).toHaveTextContent('1');
    expect(screen.getByTestId('mod')).toHaveTextContent('1');

    // StepLearn Cues & Fixes BottomSheet
    renderWithStore(<StepLearn />);
    fireEvent.click(screen.getAllByText(/Cues & Fixes|要领与避坑/)[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('PoseAnalyzer toggles standard animation between PiP, split-screen, and hidden', () => {
    const lessons = getLessons('en');
    const l1Modules = getL1Modules('en');
    const mods = getLessonModules(lessons[0], l1Modules, 'en');

    renderWithStore(
      <PoseAnalyzer
        checkpoints={mods[0].checkpoints}
        activeCheckpointIdx={0}
        refAnimType={mods[0].animType}
        refHotspot="knees"
        refTitle={mods[0].shortTitle}
      />
    );

    // Default is PiP
    const pip = screen.getByTestId('pose-ref-pip');
    expect(pip).toBeInTheDocument();

    // Click PiP -> expands to split-screen
    fireEvent.click(pip);
    expect(screen.getByTestId('pose-ref-split')).toBeInTheDocument();
    expect(screen.queryByTestId('pose-ref-pip')).not.toBeInTheDocument();

    // Hide reference -> shows restore pill -> click restore -> returns to PiP
    fireEvent.click(screen.getByLabelText(/Hide reference|隐藏标准动画/));
    expect(screen.queryByTestId('pose-ref-split')).not.toBeInTheDocument();
    const restoreBtn = screen.getByText(/Show Demo|标准动画/);
    fireEvent.click(restoreBtn);
    expect(screen.getByTestId('pose-ref-pip')).toBeInTheDocument();
  });

  it('PoseAnalyzer portals full-screen zero-scroll 100dvh viewfinder to document.body and calls onClose', () => {
    const lessons = getLessons('en');
    const l1Modules = getL1Modules('en');
    const mods = getLessonModules(lessons[0], l1Modules, 'en');
    const onClose = vi.fn();

    renderWithStore(
      <PoseAnalyzer
        checkpoints={mods[0].checkpoints}
        activeCheckpointIdx={0}
        passedCheckpointIds={[]}
        onClose={onClose}
        refAnimType={mods[0].animType}
        refHotspot="knees"
        refTitle={mods[0].shortTitle}
      />
    );

    const camContainer = screen.getByTestId('pose-camera-container');
    const fixedRoot = camContainer.closest('.fixed.inset-0');
    expect(fixedRoot).not.toBeNull();
    expect(fixedRoot?.parentElement).toBe(document.body);
    expect(fixedRoot?.className).toContain('h-[100dvh]');
    expect(camContainer.className).toContain('overflow-hidden');

    const videoEl = camContainer.querySelector('video');
    fireEvent.click(screen.getByTestId('pose-ref-pip'));
    expect(screen.getByTestId('pose-ref-split')).toBeInTheDocument();
    expect(camContainer.querySelector('video')).toBe(videoEl);

    fireEvent.click(screen.getByLabelText(/Close AI Lens|关闭 AI 镜头/));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('PoseAnalyzer automatically calls getUserMedia on mount when autoStart is enabled', () => {
    const lessons = getLessons('en');
    const l1Modules = getL1Modules('en');
    const mods = getLessonModules(lessons[0], l1Modules, 'en');
    const originalMediaDevices = navigator.mediaDevices;
    const getUserMediaSpy = vi.fn(() => new Promise<MediaStream>(() => {}));

    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: getUserMediaSpy },
      configurable: true,
    });

    try {
      const { unmount } = renderWithStore(
        <PoseAnalyzer
          checkpoints={mods[0].checkpoints}
          activeCheckpointIdx={0}
          refAnimType={mods[0].animType}
          refTitle={mods[0].shortTitle}
        />
      );

      expect(getUserMediaSpy).toHaveBeenCalledTimes(1);
      unmount();
    } finally {
      Object.defineProperty(navigator, 'mediaDevices', {
        value: originalMediaDevices,
        configurable: true,
      });
    }
  });

  it('StepLearn pins the animation stage and switches active step via horizontal step pills', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_STATE, onboardingDone: true, currentLessonId: 1 })
    );
    renderWithStore(<StepLearn />);

    const root = screen.getByTestId('step-learn-root');
    expect(root.className).toContain('overflow-hidden');

    const stepCard = screen.getByTestId('active-step-card');
    expect(stepCard).toHaveTextContent(/Step 1\/4|第 1\/4 步/);

    fireEvent.click(screen.getByTestId('step-pill-1'));
    expect(screen.getByTestId('active-step-card')).toHaveTextContent(/Step 2\/4|第 2\/4 步/);
  });

  it('StepPrep renders Off-Skates Warmup + Dry-Land Mimic before Safety Gear Check and persists Recall on L2+', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_STATE, onboardingDone: true, currentLessonId: 2 })
    );
    function Probe() {
      const { state } = useProgressStore();
      return (
        <div>
          <span data-testid="recall-done">{String(Boolean(state.completedRecalls?.[2]))}</span>
          <StepPrep />
        </div>
      );
    }
    renderWithStore(<Probe />);

    const warmup = screen.getByTestId('prep-warmup-section');
    const dryLand = screen.getByTestId('dryland-drill-card');
    const safety = screen.getByTestId('prep-safety-section');
    const recall = screen.getByTestId('review-drill-card');

    expect(warmup).toContainElement(dryLand);
    expect(
      warmup.compareDocumentPosition(safety) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(recall).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Quick Recall|旧课唤醒/));
    expect(screen.getByTestId('recall-done')).toHaveTextContent('true');
  });

  it('GuidedSessionView renders 5-step flow and StepGame when entering game step', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_STATE, onboardingDone: true, currentLessonId: 1 })
    );
    function Probe() {
      const { openSession } = useProgressStore();
      return (
        <div>
          <button type="button" onClick={() => openSession('game')}>
            go-game
          </button>
          <GuidedSessionView />
        </div>
      );
    }
    renderWithStore(<Probe />);
    fireEvent.click(screen.getByText('go-game'));
    expect(screen.getByTestId('step-game-root')).toBeInTheDocument();
    expect(screen.getByText(/Simon Says on Grass|草地西蒙说/)).toBeInTheDocument();
  });

  it('StepPrep L4 toggles between Heel Brake and No-Heel-Brake Plow Stop', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_STATE, onboardingDone: true, currentLessonId: 4 })
    );
    function Probe() {
      const { currentLesson } = useProgressStore();
      return (
        <div>
          <span data-testid="l4-title">{currentLesson.title}</span>
          <StepPrep />
        </div>
      );
    }
    renderWithStore(<Probe />);
    expect(screen.getByTestId('l4-title')).toHaveTextContent(/Heel Brake|后跟刹/);
    fireEvent.click(screen.getByText(/No Heel Brake|无刹车块/));
    expect(screen.getByTestId('l4-title')).toHaveTextContent(/Plow Stop|犁式/);
  });

  it('CurriculumView shows soft prerequisite warning when previewing Lesson 5 without L1/L4', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_STATE, onboardingDone: true, currentLessonId: 1, completedLessons: [] })
    );
    renderWithStore(<CurriculumView />);
    fireEvent.click(screen.getByText(/Push & Glide|蹬地滑行/));
    expect(screen.getByTestId('prereq-warning')).toBeInTheDocument();
    expect(screen.getByText(/Go to Lesson 1 First|先去学第 1 课/)).toBeInTheDocument();
  });

  it('GuidedSessionView opens soft pass-criteria reminder when criteria are unchecked', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_STATE, onboardingDone: true, currentLessonId: 1 })
    );
    function Probe() {
      const { openSession } = useProgressStore();
      return (
        <div>
          <button type="button" onClick={() => openSession('review')}>
            go-review
          </button>
          <GuidedSessionView />
        </div>
      );
    }
    renderWithStore(<Probe />);
    fireEvent.click(screen.getByText('go-review'));
    fireEvent.click(screen.getByText(/Mark Passed|标记本课过关/));
    expect(screen.getByText(/Pass Criteria Reminder|通关自测提醒/)).toBeInTheDocument();
  });

  it('StepLearn opens Parent-Child Game BottomSheet', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_STATE, onboardingDone: true, currentLessonId: 1 })
    );
    renderWithStore(<StepLearn />);
    fireEvent.click(screen.getByTestId('game-pill-btn'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Simon Says on Grass|草地西蒙说/)).toBeInTheDocument();
  });

  it('renders AI coach memory across TodayHomeView, StepLearn, StepReview, and ProfileView', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...DEFAULT_STATE,
        onboardingDone: true,
        currentLessonId: 2,
        coachMemory: {
          weaknesses: {
            left_ankle_in: {
              id: 'left_ankle_in',
              status: 'active',
              occurrences: 2,
              goodStreak: 0,
              lastSeenDate: '2026-12-15',
              lastLessonId: 1,
              lastRatePct: 45,
            },
          },
          nextSessionFocus: {
            generatedDate: '2026-12-15',
            fromLessonId: 1,
            headline: 'Next Focus: Left ankle upright',
            childTip: 'Keep left skate wheels vertical.',
            parentTip: 'Tighten left top buckle one notch.',
            decision: 'advance_with_focus',
            focusWeaknessIds: ['left_ankle_in'],
            source: 'local',
          },
          history: [],
        },
      })
    );

    renderWithStore(<TodayHomeView />);
    expect(screen.getByTestId('coach-focus-card')).toBeInTheDocument();

    renderWithStore(<StepLearn />);
    expect(screen.getByTestId('remedial-drill-card')).toBeInTheDocument();

    renderWithStore(<StepReview />);
    expect(screen.getByTestId('ai-review-card')).toBeInTheDocument();

    renderWithStore(<ProfileView />);
    expect(screen.getByTestId('coach-memory-card')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('open-memory-details-btn'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByTestId('live-memory-preview')).toHaveTextContent('Left Ankle Pronating Inward');
  });
});
