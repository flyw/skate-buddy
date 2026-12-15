import { useRef, useState } from 'react';
import {
  Award,
  ChevronRight,
  Compass,
  Download,
  Globe,
  KeyRound,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useCoachVoiceStore } from '../../store/CoachVoiceContext';
import { useProgressStore } from '../../store/ProgressContext';
import { exportProgressJson } from '../../utils/storage';
import { AiStudioBindPanel } from '../settings/AiStudioBindPanel';
import { BottomSheet } from '../ui/BottomSheet';

const AVATARS = ['🐧', '🦊', '🐻', '🐰', '🦁', '🚀'];

export function ProfileView() {
  const {
    state,
    locale,
    toggleLocale,
    t,
    lessons,
    selectLesson,
    reopenOnboarding,
    resetAllProgress,
    updateChildProfile,
    setHasHeelBrake,
    importProgressState,
    showToast,
  } = useProgressStore();
  const { geminiStatus, apiKey } = useCoachVoiceStore();

  const [confirmReset, setConfirmReset] = useState(false);
  const [bindSheetOpen, setBindSheetOpen] = useState(false);
  const [childName, setChildName] = useState(state.childProfile?.name || '');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const doneCount = state.completedLessons.length;
  const pct = Math.round((doneCount / lessons.length) * 100);
  const notedLessons = lessons.filter((l) => (state.notes[l.id] || '').trim().length > 0);
  const earnedBadges = state.earnedBadges || [];

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct / 100);

  const handleExportJson = () => {
    const json = exportProgressJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skatebuddy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(locale === 'en' ? 'Backup JSON exported!' : '训练进度已导出为 JSON！');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    importProgressState(text);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-20 -mx-4 px-4 pt-[calc(0.85rem+env(safe-area-inset-top,0px))] pb-3 bg-[#F2F2F7] border-b border-black/[0.05]">
        <div className="text-xs font-semibold text-slate-600">{t.profile.sub}</div>
        <h1 className="text-[26px] leading-tight font-extrabold tracking-tight text-slate-900">
          {t.profile.title}
        </h1>
      </div>

      {/* Circular Summary Card */}
      <section className="app-card p-5 space-y-4">
        <div className="flex items-center gap-4">
          <div className="relative w-22 h-22 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 96 96">
              <circle cx="48" cy="48" r={radius} fill="none" stroke="#F1F5F9" strokeWidth="8" />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="url(#profileGrad)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
              <defs>
                <linearGradient id="profileGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#4f46e5" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
              </defs>
            </svg>
            <span className="absolute text-base font-extrabold text-slate-900 tabular-nums">
              {pct}%
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-indigo-600">{t.profile.bootcamp}</div>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">
              {t.profile.passedCount} {doneCount} / {lessons.length} {t.profile.lessonsUnit}
            </div>
            <p className="text-xs text-slate-600 mt-1">
              {doneCount === 12 ? t.profile.graduated : t.profile.keepGoing}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 pt-1">
          {[1, 2, 3, 4].map((w) => {
            const weekLessons = lessons.filter((l) => l.week === w);
            const weekDone = weekLessons.filter((l) =>
              state.completedLessons.includes(l.id)
            ).length;
            return (
              <div key={w} className="p-2.5 rounded-2xl bg-slate-50 text-center">
                <div className="text-[11px] font-bold text-slate-500">
                  {locale === 'en' ? `${t.profile.weekPrefix} ${w}` : `阶段 ${w}`}
                </div>
                <div className="text-sm font-extrabold text-slate-900 mt-0.5 tabular-nums">
                  {weekDone}/3
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Child Profile & Badges Wall */}
      <section className="app-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-extrabold text-slate-900">
            {locale === 'en' ? 'Skater Profile & Badges' : '宝贝档案与荣誉勋章'}
          </div>
          <span className="text-xs font-bold text-amber-600 inline-flex items-center gap-1">
            <Award className="w-3.5 h-3.5" />
            <span>
              {earnedBadges.length}/{lessons.length}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            {AVATARS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() =>
                  updateChildProfile({ name: childName.trim(), avatar: em })
                }
                className={`w-8 h-8 rounded-lg text-base flex items-center justify-center transition ${
                  (state.childProfile?.avatar || '🐧') === em
                    ? 'bg-indigo-100 ring-2 ring-indigo-500'
                    : 'bg-slate-50'
                }`}
              >
                {em}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={childName}
            onChange={(e) => {
              setChildName(e.target.value);
              updateChildProfile({
                name: e.target.value,
                avatar: state.childProfile?.avatar || '🐧',
              });
            }}
            maxLength={16}
            placeholder={locale === 'en' ? 'Child nickname' : '宝贝小名'}
            className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 outline-none"
          />
        </div>

        <div className="grid grid-cols-6 gap-1.5 pt-1">
          {lessons.map((l) => {
            const unlocked =
              earnedBadges.includes(`lesson-${l.id}`) ||
              state.completedLessons.includes(l.id);
            return (
              <div
                key={l.id}
                className={`h-9 rounded-xl flex items-center justify-center text-xs font-extrabold ${
                  unlocked
                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                    : 'bg-slate-100 text-slate-400'
                }`}
              >
                {unlocked ? `⭐${l.id}` : l.id}
              </div>
            );
          })}
        </div>
      </section>

      {/* Notes Grouped List */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            {t.profile.notesTitle} ({notedLessons.length})
          </h2>
        </div>
        {notedLessons.length === 0 ? (
          <div className="app-card p-5 text-center text-xs text-slate-500">
            {t.profile.notesEmpty}
          </div>
        ) : (
          <div className="app-card divide-y divide-slate-100 overflow-hidden">
            {notedLessons.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => selectLesson(l.id, true, 'review')}
                className="w-full text-left px-4 py-3.5 flex items-start justify-between gap-2 active:bg-slate-50 transition"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-extrabold text-indigo-600">
                    {locale === 'en' ? `Lesson ${l.id}` : `第 ${l.id} 课`}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {state.notes[l.id]}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* iOS Settings Grouped Actions */}
      <section className="space-y-2">
        <h2 className="text-xs font-bold text-slate-600 uppercase tracking-wider px-1">
          {t.profile.settingsTitle}
        </h2>
        <div className="app-card divide-y divide-slate-100 overflow-hidden">
          <button
            type="button"
            onClick={toggleLocale}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left active:bg-slate-50 transition"
          >
            <span className="flex items-center gap-3 text-sm font-bold text-slate-800">
              <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Globe className="w-4 h-4" />
              </span>
              <span>{t.profile.language}</span>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-extrabold text-slate-700">
              {locale === 'en' ? 'English → 中文' : '中文 → English'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setHasHeelBrake(!(state.hasHeelBrake ?? true))}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left active:bg-slate-50 transition"
          >
            <span className="flex items-center gap-3 text-sm font-bold text-slate-800">
              <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <span>{locale === 'en' ? 'Skate Brake Setup' : '轮滑鞋刹车配置'}</span>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-extrabold text-slate-700">
              {(state.hasHeelBrake ?? true)
                ? locale === 'en'
                  ? 'With Heel Brake'
                  : '带后跟刹车块'
                : locale === 'en'
                  ? 'No Heel Brake'
                  : '无刹车块（平花鞋）'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setBindSheetOpen(true)}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left active:bg-slate-50 transition"
          >
            <span className="flex items-center gap-3 text-sm font-bold text-slate-800">
              <span className="w-7 h-7 rounded-lg bg-cyan-100 text-cyan-700 flex items-center justify-center">
                <KeyRound className="w-4 h-4" />
              </span>
              <span>{t.profile.geminiBind}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className={`text-xs font-bold ${
                  geminiStatus === 'connected'
                    ? 'text-emerald-600'
                    : apiKey
                      ? 'text-amber-600'
                      : 'text-slate-500'
                }`}
              >
                {geminiStatus === 'connected'
                  ? t.profile.connected
                  : apiKey
                    ? t.profile.reconnect
                    : t.profile.unbound}
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </span>
          </button>

          <button
            type="button"
            onClick={reopenOnboarding}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left active:bg-slate-50 transition"
          >
            <span className="flex items-center gap-3 text-sm font-bold text-slate-800">
              <span className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
                <Compass className="w-4 h-4" />
              </span>
              <span>{t.profile.reopenOnboarding}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* Export / Import JSON Backup */}
          <div className="px-4 py-3 flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="flex-1 h-9 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-95"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{locale === 'en' ? 'Export Backup' : '导出进度'}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 h-9 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-95"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{locale === 'en' ? 'Import Backup' : '恢复进度'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={(e) => void handleImportFile(e)}
              className="hidden"
            />
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full px-4 py-3.5 flex items-center justify-between text-left active:bg-slate-50 transition"
            >
              <span className="flex items-center gap-3 text-sm font-bold text-rose-600">
                <span className="w-7 h-7 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center">
                  <RotateCcw className="w-4 h-4" />
                </span>
                <span>{t.profile.resetAll}</span>
              </span>
            </button>
          ) : (
            <div className="p-4 bg-rose-50/70 space-y-2.5 animate-pop">
              <div className="text-xs font-bold text-rose-900">{t.profile.resetConfirm}</div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetAllProgress();
                    setConfirmReset(false);
                  }}
                  className="flex-1 h-10 rounded-xl bg-rose-600 text-white text-xs font-bold active:scale-95 transition"
                >
                  {t.profile.confirmReset}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 h-10 rounded-xl bg-white text-slate-700 text-xs font-bold shadow-xs active:scale-95 transition"
                >
                  {t.profile.cancel}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <BottomSheet
        open={bindSheetOpen}
        onClose={() => setBindSheetOpen(false)}
        title={t.profile.bindSheetTitle}
        subtitle={t.profile.bindSheetSub}
      >
        <AiStudioBindPanel onBound={() => setBindSheetOpen(false)} />
      </BottomSheet>
    </div>
  );
}
