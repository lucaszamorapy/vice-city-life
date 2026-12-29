import { Activity, Home, User } from 'lucide-react';
import type { MainTab } from '../types/domain';

interface BottomNavProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
}

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  const items: { id: MainTab; label: string; Icon: typeof Home }[] = [
    { id: 'home', label: 'Início', Icon: Home },
    { id: 'activities', label: 'Atividades', Icon: Activity },
    { id: 'account', label: 'Conta', Icon: User },
  ];

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#22222B] bg-[#0E0E12]/95 backdrop-blur-md safe-pb"
    >
      <div className="mx-auto flex max-w-md items-center justify-around px-2 pt-2 pb-1">
        {items.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`flex min-h-[44px] min-w-[76px] flex-col items-center justify-center gap-1 rounded-xl px-3 py-1.5 transition-colors ${
                active ? 'text-white' : 'text-zinc-500 active:text-zinc-300'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
              <span className="text-[11px] font-medium tracking-tight">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
