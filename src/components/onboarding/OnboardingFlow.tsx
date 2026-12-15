import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Globe,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useProgressStore } from '../../store/ProgressContext';

const AVATARS = ['🐧', '🦊', '🐻', '🐰', '🦁', '🚀'];

export function OnboardingFlow() {
  const { state, locale, toggleLocale, t, completeOnboarding } = useProgressStore();
  const [step, setStep] = useState(0);
  const [selectedStart, setSelectedStart] = useState(state.currentLessonId || 1);
  const [childName, setChildName] = useState(state.childProfile?.name || '');
  const [avatar, setAvatar] = useState(state.childProfile?.avatar || '🐧');

  const finish = (startId: number) => {
    completeOnboarding(startId, {
      name: childName.trim(),
      avatar,
    });
  };

  return (
    <div
      data-testid="onboarding-root"
      className="fixed inset-0 z-50 h-[100dvh] flex justify-center bg-[#F2F2F7] overflow-hidden"
    >
      <div className="w-full md:max-w-[480px] h-full bg-gradient-to-b from-indigo-50 via-white to-cyan-50 flex flex-col overflow-hidden md:shadow-2xl">
        {/* Top Progress Bar + Language Switcher */}
        <div className="shrink-0 px-5 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] pb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === step ? 'w-7 bg-indigo-600' : 'w-2 bg-slate-300'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLocale}
              className="px-2.5 py-1 rounded-full bg-white shadow-xs text-[11px] font-extrabold text-slate-700 inline-flex items-center gap-1 active:scale-95 transition"
            >
              <Globe className="w-3 h-3 text-indigo-600" />
              <span>{locale === 'en' ? '中文' : 'EN'}</span>
            </button>
            <button
              type="button"
              onClick={() => finish(selectedStart)}
              className="px-2.5 py-1 rounded-full text-xs font-bold text-slate-500 active:opacity-70 transition"
            >
              {t.onboarding.skip}
            </button>
          </div>
        </div>

        {/* Center Content (independently scrollable so bottom CTA never overflows) */}
        <div className="flex-1 min-h-0 overflow-y-auto app-scroll-area px-5 py-3">
          {step === 0 && (
            <div className="space-y-5 animate-pop">
              <div className="w-16 h-16 rounded-[20px] bg-gradient-to-br from-indigo-600 via-cyan-600 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25">
                <Sparkles className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <span className="inline-block px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold">
                  {t.onboarding.s0Badge}
                </span>
                <h1 className="text-[28px] font-extrabold text-slate-900 leading-tight tracking-tight">
                  {t.onboarding.s0Title1}
                  <br />
                  {t.onboarding.s0Title2}
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed">{t.onboarding.s0Desc}</p>
              </div>

              {/* Optional Child Profile (nickname + avatar) */}
              <div className="app-card p-4 space-y-3">
                <div className="text-xs font-extrabold text-slate-800">
                  {locale === 'en' ? 'Little Skater Profile (Optional)' : '宝贝档案（选填，语音私教将直呼名字）'}
                </div>
                <div className="flex items-center gap-1.5">
                  {AVATARS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setAvatar(em)}
                      className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center transition ${
                        avatar === em
                          ? 'bg-indigo-100 ring-2 ring-indigo-500 scale-105'
                          : 'bg-slate-50 hover:bg-slate-100'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  maxLength={16}
                  placeholder={locale === 'en' ? 'Child nickname (e.g. Leo)' : '宝贝小名（如：乐乐）'}
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 focus:border-indigo-500 text-sm text-slate-900 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {t.onboarding.weeks.map((item) => (
                  <div key={item.week} className="app-card p-3">
                    <div className="text-xs font-extrabold text-indigo-600">{item.week}</div>
                    <div className="text-xs font-bold text-slate-800 mt-1">{item.text}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5 animate-pop">
              <div className="w-16 h-16 rounded-[20px] bg-gradient-to-br from-amber-500 to-rose-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/25">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                  {t.onboarding.s1Badge}
                </span>
                <h2 className="text-2xl font-extrabold text-slate-900">{t.onboarding.s1Title}</h2>
              </div>
              <div className="app-card divide-y divide-slate-100 overflow-hidden">
                {t.onboarding.rules.map((rule) => (
                  <div key={rule.title} className="p-4">
                    <div className="text-sm font-extrabold text-slate-900">{rule.title}</div>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{rule.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5 animate-pop">
              <div className="w-16 h-16 rounded-[20px] bg-gradient-to-br from-cyan-500 to-emerald-500 text-white flex items-center justify-center shadow-lg shadow-cyan-500/25">
                <Compass className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h2 className="text-2xl font-extrabold text-slate-900">{t.onboarding.s3Title}</h2>
                <p className="text-xs text-slate-500">{t.onboarding.s3Sub}</p>
              </div>
              <div className="space-y-2.5">
                {t.onboarding.levels.map((lv) => {
                  const active = selectedStart === lv.lessonId;
                  return (
                    <button
                      key={lv.lessonId}
                      type="button"
                      onClick={() => setSelectedStart(lv.lessonId)}
                      className={`w-full text-left p-4 rounded-[20px] transition active:scale-[0.98] ${
                        active
                          ? 'bg-indigo-50 ring-2 ring-indigo-600 shadow-xs'
                          : 'bg-white shadow-[0_2px_10px_rgba(15,23,42,0.04)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {lv.badge}
                        </span>
                        {active && <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0" />}
                      </div>
                      <div className="text-sm font-extrabold text-slate-900 mt-2">{lv.title}</div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{lv.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bottom CTA (pinned inside 100dvh viewport) */}
        <div
          data-testid="onboarding-footer"
          className="shrink-0 px-5 pt-2.5 pb-[calc(0.85rem+env(safe-area-inset-bottom,0px))] bg-white/90 backdrop-blur-xs border-t border-black/[0.06] flex items-center gap-2.5"
        >
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="h-13 px-5 rounded-2xl bg-white text-slate-700 font-bold text-sm shadow-xs active:scale-95 transition"
            >
              {t.onboarding.back}
            </button>
          )}
          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="flex-1 h-13 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white font-extrabold text-base shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 active:scale-[0.97] transition"
            >
              <span>{t.onboarding.next}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => finish(selectedStart)}
              className="flex-1 h-13 rounded-2xl bg-gradient-to-r from-indigo-600 to-emerald-500 text-white font-extrabold text-base shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 active:scale-[0.97] transition"
            >
              <span>
                {locale === 'en'
                  ? `${t.onboarding.enterLesson} ${selectedStart}`
                  : `${t.onboarding.enterLesson} ${selectedStart} 课`}
              </span>
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
