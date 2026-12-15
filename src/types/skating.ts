export type AnimType =
  | 'l1_knight'
  | 'l1_posture'
  | 'l1_fall'
  | 'l1_weight_shift'
  | 'l1_penguin_squat'
  | 'penguin'
  | 'ready_roll'
  | 'lemon'
  | 'push_glide'
  | 'heel_brake'
  | 'grass_stop'
  | 'glide_stop'
  | 'a_frame_turn'
  | 'scissor_turn'
  | 'single_foot'
  | 's_plow'
  | 't_stop'
  | 'slalom_crack'
  | 'free_skate';

export type L1HotspotId = 'feet' | 'knees' | 'torso' | 'hands';

export type TimerPhase = 'warmup' | 'core' | 'cooldown';

export type Locale = 'en' | 'zh';
export type TrainingStep = 'prep' | 'learn' | 'game' | 'cooldown' | 'review';

export type NavTab = 'train' | 'curriculum' | 'toolkit' | 'profile';

export type CoachVerbosity = 'full' | 'brief' | 'muted';

export type CheckpointRuleId =
  | 'kneel_both'
  | 'single_knee_up'
  | 'hands_on_thigh_lean'
  | 'low_v_stance'
  | 'squat_ready'
  | 'forward_fall_tuck'
  | 'weight_shift_lift'
  | 'hands_on_knees_squat'
  | 'general_low_stance'
  | 'wide_stance_squat'
  | 'heel_brake_stance'
  | 'side_push_extend'
  | 'scissor_stance'
  | 'single_foot_straight'
  | 't_stop_stance'
  | 'ready_roll_parallel'
  | 'a_frame_turn_lean'
  | 'grass_jog_stop';

export interface StepCheckpoint {
  id: string;
  stepIdx: number;
  title: string;
  cameraAngle: 'side' | 'front';
  voiceIntro: string;
  passRule: string;
  ruleId: CheckpointRuleId;
  holdSeconds: number;
  voiceFix: string;
  voicePass: string;
}

export interface RewardSticker {
  id: string;
  emoji: string;
  titleZh: string;
  titleEn: string;
  lessonId: number;
  date: string;
  tier: 'star' | 'trophy';
}

export interface ChildProfile {
  name: string;
  avatar: string;
}

export type WeaknessId =
  | 'straight_knees'
  | 'upright_torso'
  | 'hunched_back'
  | 'low_hands'
  | 'left_ankle_in'
  | 'right_ankle_in';

export type WeaknessStatus = 'suspected' | 'active' | 'improving' | 'mastered';

export interface WeaknessRecord {
  id: WeaknessId;
  status: WeaknessStatus;
  occurrences: number;
  goodStreak: number;
  lastSeenDate: string;
  lastLessonId: number;
  lastRatePct: number;
  masteredDate?: string;
}

export interface RemedialMicroDrill {
  weaknessId: WeaknessId;
  title: string;
  durationSec: number;
  childCue: string;
  parentCue: string;
  gearCheckId?: string;
}

export interface NextSessionFocus {
  generatedDate: string;
  fromLessonId: number;
  headline: string;
  childTip: string;
  parentTip: string;
  decision: 'advance' | 'advance_with_focus' | 'consolidate';
  focusWeaknessIds: WeaknessId[];
  recentWin?: string;
  source: 'gemini' | 'local';
}

export interface CoachMemory {
  weaknesses: Partial<Record<WeaknessId, WeaknessRecord>>;
  nextSessionFocus?: NextSessionFocus;
  lastConsolidatedDate?: string;
  lastConsolidatedLessonId?: number;
  history: Array<{
    date: string;
    lessonId: number;
    goodRatePct: number;
    triggeredIds: WeaknessId[];
  }>;
}

export interface PoseSessionSummary {
  lessonId: number;
  date: string;
  goodRatePct: number;
  topIssue: string;
  samples: number;
  weaknessCounts?: Partial<Record<WeaknessId, number>>;
}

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
  durationMin?: number;
  steps?: string[];
  coachTip?: string;
  animType?: AnimType;
}

export interface MistakeItem {
  mistake: string;
  consequence?: string;
  fix: string;
}

export interface LessonReviewDrill {
  title: string;
  detail: string;
  fromLessonId: number;
}

export interface LessonGameDrill {
  title: string;
  durationMin: number;
  rules: string;
  parentRole: string;
}

export interface LessonDryLandDrill {
  title: string;
  cue: string;
  durationSec: number;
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
  dryLandDrill?: LessonDryLandDrill;
  reviewDrill?: LessonReviewDrill;
  gameDrill?: LessonGameDrill;
  requiredLessonIds?: number[];
}

export type LearnStageMode = 'anim' | 'video' | 'ai';

export interface SkatingState {
  schemaVersion?: number;
  currentLessonId: number;
  l1ActiveModuleIdx: number;
  l1ActiveHotspot: L1HotspotId;
  l1GearChecks: string[];
  l1LiftCount: number;
  activeVideoIdx: number;
  completedLessons: number[];
  completedDrills: Record<number, string[]>;
  completedCriteria: Record<number, number[]>;
  completedCheckpoints: Record<string, string[]>;
  notes: Record<number, string>;
  safetyChecks: string[];
  safetyCheckedDate?: string;
  onboardingDone: boolean;
  voiceEnabled?: boolean;
  coachVerbosity?: CoachVerbosity;
  locale?: Locale;
  childProfile?: ChildProfile;
  earnedBadges?: string[];
  poseSummaries?: Record<number, PoseSessionSummary>;
  hasHeelBrake?: boolean;
  completedRecalls?: Record<number, boolean>;
  completedGames?: Record<number, boolean>;
  coachMemory?: CoachMemory;
  rewardStars?: number;
  rewardStickers?: RewardSticker[];
}
