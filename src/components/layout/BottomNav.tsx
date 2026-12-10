import { BookOpen, Flame, ShieldCheck, User } from 'lucide-react';
import { useSkatingStore } from '../../store/useSkatingStore';
import type { NavTab } from '../../types/skating';
import { triggerHaptic } from '../../utils/audio';

export function BottomNav() {
  const { activeTab, setActiveTab, t } = useSkatingStore();

  const navItems: { id: NavTab; label: string; icon: typeof Flame }[] = [
    { id: 'train', label: t.nav.train, icon: Flame },
    { id: 'curriculum', label: t.nav.curriculum, icon: BookOpen },
    { id: 'toolkit', label: t.nav.toolkit, icon: ShieldCheck },
    { id: 'profile', label: t.nav.profile, icon: User },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 flex justify-center pointer-events-none">
      <div className="w-full max-w-[440px] bg-white/85 backdrop-blur-xl border-t border-black/[0.06] pb-safe pointer-events-auto">
        <div className="grid grid-cols-4 h-[56px]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex flex-col items-center justify-center gap-0.5 transition active:scale-90 ${
                  active ? 'text-indigo-600' : 'text-slate-400'
                }`}
              >
                <Icon className="w-[22px] h-[22px]" strokeWidth={active ? 2.4 : 1.9} />
                <span className={`text-[10px] leading-none ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
