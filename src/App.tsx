import { useState } from 'react';
import { AppProvider, useApp } from './app/AppContext';
import { AccountScreen } from './features/account/AccountScreen';
import { ActivitiesScreen } from './features/activities/ActivitiesScreen';
import { CardioScreen } from './features/cardio/CardioScreen';
import { FocusScreen } from './features/focus/FocusScreen';
import { HomeScreen } from './features/home/HomeScreen';
import { LeisureScreen } from './features/leisure/LeisureScreen';
import { NutritionScreen } from './features/nutrition/NutritionScreen';
import { SleepScreen } from './features/sleep/SleepScreen';
import { StrengthScreen } from './features/strength/StrengthScreen';
import { BottomNav } from './shared/components/BottomNav';
import type { AttributeKey, MainTab } from './shared/types/domain';

function AppShell() {
  const { loading, error } = useApp();
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [activeAttribute, setActiveAttribute] = useState<AttributeKey | null>(null);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0D] text-sm text-zinc-400">
        Carregando Vice City Life...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A0A0D] p-6 text-center">
        <p className="text-base font-semibold text-rose-400">Erro ao inicializar banco local</p>
        <p className="mt-2 text-xs text-zinc-400">{error}</p>
      </div>
    );
  }

  const renderContent = () => {
    if (activeTab === 'home' && activeAttribute) {
      const goBack = () => setActiveAttribute(null);
      switch (activeAttribute) {
        case 'strength':
          return <StrengthScreen onBack={goBack} />;
        case 'cardio':
          return <CardioScreen onBack={goBack} />;
        case 'focus':
          return <FocusScreen onBack={goBack} />;
        case 'nutrition':
          return <NutritionScreen onBack={goBack} />;
        case 'sleep':
          return <SleepScreen onBack={goBack} />;
        case 'leisure':
          return <LeisureScreen onBack={goBack} />;
      }
    }

    if (activeTab === 'activities') {
      return <ActivitiesScreen />;
    }
    if (activeTab === 'account') {
      return <AccountScreen />;
    }
    return <HomeScreen onOpenAttribute={(key) => setActiveAttribute(key)} />;
  };

  return (
    <div className="min-h-screen bg-[#0A0A0D] text-white">
      <main className="mx-auto max-w-md px-4 pb-24 safe-pt">
        {renderContent()}
      </main>
      <BottomNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'home') {
            setActiveAttribute(null);
          } else {
            setActiveAttribute(null);
          }
        }}
      />
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
