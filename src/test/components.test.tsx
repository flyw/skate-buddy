import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TodayHomeView } from '../components/home/TodayHomeView';
import { OnboardingFlow } from '../components/onboarding/OnboardingFlow';
import { StepPrep } from '../components/training/StepPrep';
import { BottomSheet } from '../components/ui/BottomSheet';
import { ErrorBoundary } from '../components/ui/ErrorBoundary';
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
});
