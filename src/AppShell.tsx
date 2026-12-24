import { lazy, Suspense, useEffect, useState } from 'react';
import { Users, ScanLine, Trophy, UserRound, ChevronDown, RefreshCw } from 'lucide-react';
import { useData } from './context/DataContext';
import { useCompactOnScroll, useSlidingThumb } from './ui/motion';
import AppLogo from './AppLogo';
import AthletesScreen from './screens/AthletesScreen';
import { AthletePicker, Avatar } from './screens/athletes/AthleteSheets';
import { ScreenLoading, ScreenError } from './components/ScreenStates';
import type { Player } from './types/athletics';
import type { TestMethod } from './screens/TestScreen';

const ProfileScreen = lazy(() => import('./screens/ProfileScreen'));
const TestScreen = lazy(() => import('./screens/TestScreen'));
const RankingsScreen = lazy(() => import('./screens/RankingsScreen'));

type Tab = 'athletes' | 'test' | 'rankings' | 'profile';
const LAST_ATHLETE = 'last_athlete_id';
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

export default function AppShell() {
  const { t, language, setLanguage, players, activePlayer, selectedPlayerId, setSelectedPlayerId, isLoading, loadError, refreshData, isSyncing } = useData();
  const [tab, setTab] = useState<Tab>(() => (read(LAST_ATHLETE) ? 'profile' : 'athletes'));
  const [picker, setPicker] = useState(false);
  const [testMethod, setTestMethod] = useState<TestMethod>('video');

  // Reopen the athlete the coach looked at last (main use: checking one athlete)
  useEffect(() => {
    if (selectedPlayerId || players.length === 0) return;
    const last = read(LAST_ATHLETE);
    if (last && players.some(p => p.id === last)) setSelectedPlayerId(last);
    else if (tab === 'profile') setTab('athletes');
  }, [players, selectedPlayerId, setSelectedPlayerId, tab]);
  useEffect(() => { if (selectedPlayerId) write(LAST_ATHLETE, selectedPlayerId); }, [selectedPlayerId]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [tab]);

  const openAthlete = (p: Player) => { setSelectedPlayerId(p.id); setTab('profile'); };
  const go = (next: Tab) => { if (next === 'profile' && !activePlayer) { setPicker(true); return; } setTab(next); };

  const compact = useCompactOnScroll();
  const { ref: tabsRef, style: thumbStyle } = useSlidingThumb<HTMLDivElement>(tab);

  const tabs: { id: Tab; label: string; icon: typeof Users }[] = [
    { id: 'athletes', label: t.s.navAthletes, icon: Users },
    { id: 'test', label: t.s.navTest, icon: ScanLine },
    { id: 'rankings', label: t.s.navRankings, icon: Trophy },
    { id: 'profile', label: t.s.navProfile, icon: UserRound },
  ];

  let content;
  if (loadError && players.length === 0) content = <ScreenError message={loadError} onRetry={refreshData} />;
  else if (isLoading && players.length === 0) content = <ScreenLoading />;
  else if (tab === 'athletes') content = <AthletesScreen onOpen={openAthlete} />;
  else if (tab === 'rankings') content = <RankingsScreen onOpen={openAthlete} />;
  else if (tab === 'test') content = <TestScreen method={testMethod} setMethod={setTestMethod} onPickAthlete={() => setPicker(true)} />;
  else if (activePlayer) content = <ProfileScreen onNewTest={() => { setTestMethod('video'); setTab('test'); }} onRecordFv={() => { setTestMethod('fv'); setTab('test'); }} />;
  else content = (
    <div className="card state-box">
      <UserRound size={32} className="text-faint" />
      <h2 className="text-lg font-bold text-text">{t.s.noAthleteTitle}</h2>
      <p className="text-sm max-w-xs">{t.s.noAthleteBody}</p>
      <button type="button" className="btn-primary" onClick={() => setTab('athletes')}>{t.s.goToAthletes}</button>
    </div>
  );

  return (
    <div className="min-h-svh text-text lg:flex">
      {/* desktop rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-4 lg:h-[calc(100svh-2rem)] lg:my-4 lg:ms-4 glass rounded-[2rem] p-4 gap-1 print:hidden">
        <div className="flex items-center gap-2.5 px-2 pb-4">
          <AppLogo size={34} />
          <span className="font-bold tracking-wide">{t.s.appName}</span>
        </div>
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => go(id)} aria-current={tab === id ? 'page' : undefined}
            className={`flex items-center gap-3 rounded-full px-4 min-h-[48px] font-semibold transition-colors ${tab === id ? 'bg-text/12 text-accent-hover' : 'text-muted hover:text-text hover:bg-text/5'}`}>
            <Icon size={20} />{label}
          </button>
        ))}
      </aside>

      <div className="flex-1 min-w-0">
        {/* top bar */}
        <header className="sticky top-0 z-[100] pt-[env(safe-area-inset-top)] pointer-events-none print:hidden">
          <div className="max-w-5xl mx-auto flex items-center gap-2 px-4 pt-3 pb-1 *:pointer-events-auto">
            <button type="button" onClick={() => setPicker(true)} className="glass flex-1 lg:flex-none lg:w-80 min-w-0 flex items-center gap-2.5 rounded-full ps-1.5 pe-4 h-12 text-start">
              {activePlayer ? <Avatar name={activePlayer.full_name} size={34} active /> : <Avatar name="?" size={34} />}
              <span className="flex-1 min-w-0 truncate text-sm font-semibold">{activePlayer?.full_name ?? t.s.chooseAthlete}</span>
              <ChevronDown size={16} className="text-faint shrink-0" />
            </button>
            {isSyncing && <RefreshCw size={16} className="text-faint animate-spin shrink-0" aria-hidden />}
            <button type="button" onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')} lang={language === 'ar' ? 'en' : 'ar'}
              aria-label={language === 'ar' ? undefined : 'عربي'} className="glass shrink-0 lg:ms-auto rounded-full size-12 text-sm font-bold">
              {language === 'ar' ? 'EN' : 'ع'}
            </button>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+112px)] lg:pb-10">
          <Suspense fallback={<ScreenLoading />}>
            <div key={tab} className="animate-fade-in">{content}</div>
          </Suspense>
        </main>
      </div>

      <div className="edge-fade edge-fade-top print:hidden" aria-hidden />
      <div className="edge-fade edge-fade-bottom lg:hidden print:hidden" aria-hidden />

      {/* phone: floating tab bar, shrinks while scrolling down */}
      <nav className="lg:hidden glass tabbar print:hidden" data-compact={compact} aria-label="Main">
        <div ref={tabsRef} className="tabbar-track">
          <span className="tabbar-thumb" style={thumbStyle} aria-hidden />
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => go(id)} aria-current={tab === id ? 'page' : undefined} data-on={tab === id} className="tabbar-item">
              <Icon size={23} strokeWidth={tab === id ? 2.4 : 2} aria-hidden />
              <span className="tabbar-label">{label}</span>
            </button>
          ))}
        </div>
      </nav>

      <AthletePicker open={picker} onClose={() => setPicker(false)} onPick={p => { setSelectedPlayerId(p.id); if (tab === 'athletes' || tab === 'rankings') setTab('profile'); }} />
    </div>
  );
}
