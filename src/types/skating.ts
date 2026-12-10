export type AnimType =
  | 'l1_knight'
  | 'l1_posture'
  | 'l1_fall'
  | 'l1_weight_shift'
  | 'l1_penguin_squat'
  | 'penguin'
  | 'lemon'
  | 'push_glide'
  | 'heel_brake'
  | 'glide_stop'
  | 'scissor_turn'
  | 'single_foot'
  | 's_plow'
  | 't_stop'
  | 'slalom_crack'
  | 'free_skate';

export type L1HotspotId = 'feet' | 'knees' | 'torso' | 'hands';

export type TimerPhase = 'warmup' | 'core' | 'cooldown';

export type Locale = 'en' | 'zh';
export type TrainingStep = 'prep' | 'learn' | 'cooldown' | 'review';

export type NavTab = 'train' | 'curriculum' | 'toolkit' | 'profile';

export interface SafetyItem {
  id: string;
  label: string;
  desc: string;
}

export interface GearCheckItem {
  id: string;
  title: string;
  desc: string;
}

export interface L1Hotspot {
  id: L1HotspotId;
  label: string;
  detail: string;
}

export interface L1Module {
  id: string;
  shortTitle: string;
  title: string;
  duration: string;
  animType: AnimType;
  caption: string;
  steps?: string[];
  hotspots?: L1Hotspot[];
}

export interface LessonVideo {
  tab: string;
  id: string;
  title: string;
}

export interface DrillItem {
  id: string;
  title: string;
  detail: string;
}

export interface MistakeItem {
  mistake: string;
  consequence?: string;
  fix: string;
}

export interface Lesson {
  id: number;
  week: number;
  weekTitle: string;
  title: string;
  subtitle: string;
  venue: string;
  animType: AnimType;
  animCaption: string;
  videos: LessonVideo[];
  drills: DrillItem[];
  cues: string[];
  mistakes: MistakeItem[];
  passCriteria: string[];
}

export type LearnStageMode = 'anim' | 'video' | 'ai';

export interface SkatingState {
  currentLessonId: number;
  l1ActiveModuleIdx: number;
  l1ActiveHotspot: L1HotspotId;
  l1GearChecks: string[];
  l1LiftCount: number;
  activeVideoIdx: number;
  completedLessons: number[];
  completedDrills: Record<number, string[]>;
  completedCriteria: Record<number, number[]>;
  notes: Record<number, string>;
  safetyChecks: string[];
  onboardingDone: boolean;
  voiceEnabled?: boolean;
  locale?: Locale;
}
