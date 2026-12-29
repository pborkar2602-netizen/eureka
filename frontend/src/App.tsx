import { useEffect, useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import { Navbar } from '@/components/layout/Navbar';
import { CommandPalette } from '@/components/common/CommandPalette';

const LandingPage = lazy(() => import('@/pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const BenchmarksPage = lazy(() => import('@/pages/BenchmarksPage').then((m) => ({ default: m.BenchmarksPage })));
const ConsoleShell = lazy(() => import('@/components/console/ConsoleShell').then((m) => ({ default: m.ConsoleShell })));

function AppInner() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const location = useLocation();
  const isConsole = location.pathname.startsWith('/console');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      {!isConsole && <Navbar onOpenCommandPalette={() => setPaletteOpen(true)} />}

      <Suspense
        fallback={
          <div className="min-h-screen bg-[var(--bg-base)] flex items-center justify-center font-mono text-xs text-[var(--text-muted)]">
            Initializing Modbus IDS Command Center...
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/benchmarks" element={<BenchmarksPage />} />
          <Route path="/console/*" element={<ConsoleShell onOpenCommandPalette={() => setPaletteOpen(true)} />} />
        </Routes>
      </Suspense>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AppInner />
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
