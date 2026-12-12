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
    <nav className="shrink-0 z-30 bg-white border-t border-black/[0.08] pb-safe">
      <div className="grid grid-cols-4 h-[58px]">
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
                const el = document.querySelector('.app-scroll-area');
                if (el) el.scrollTop = 0;
              }}
              className={`flex flex-col items-center justify-center gap-0.5 transition active:scale-90 ${
                active ? 'text-indigo-600' : 'text-slate-400'
              }`}
            >
              <span
                className={`px-3 py-0.5 rounded-full transition ${
                  active ? 'bg-indigo-50/90' : ''
                }`}
              >
                <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.4 : 1.9} />
              </span>
              <span className={`text-[10px] leading-none ${active ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
