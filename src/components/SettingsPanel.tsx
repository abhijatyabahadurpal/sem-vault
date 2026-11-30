import { useState } from 'react';
import { Palette, Moon, Sun, Sparkles, Check, X, RotateCcw } from 'lucide-react';
import { useAppearance, type ThemeId } from '@/lib/appearance';

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const { theme, themes, setTheme, dark, toggleDark, glass, toggleGlass } = useAppearance();
  const [pickedTheme, setPickedTheme] = useState<ThemeId>(theme);

  function chooseTheme(id: ThemeId) {
    setPickedTheme(id);
    setTheme(id);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-md animate-fade-in" onClick={onClose} />
      <div className="relative glass-strong w-full sm:max-w-lg sm:rounded-[28px] rounded-t-[28px] overflow-hidden animate-scale-in max-h-[92vh] flex flex-col">
        <div className="relative overflow-hidden bg-ink-900 px-6 py-6 text-white shrink-0">
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 grid place-items-center mb-3">
                <Palette className="w-5 h-5 text-brand-300" />
              </div>
              <h2 className="font-display font-800 text-2xl">Appearance</h2>
              <p className="text-white/55 text-sm mt-1">Pick a theme, switch light or dark, and tune the glass effect.</p>
            </div>
            <button onClick={onClose} className="p-2 rounded-xl bg-white/10 text-white/80 hover:bg-white/20">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="absolute -right-12 -top-20 w-48 h-48 rounded-full border-[28px] border-brand-400/15" />
        </div>

        <div className="p-6 space-y-7 overflow-y-auto scrollbar-thin">
          {/* Theme picker */}
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] font-800 text-ink-500 mb-3">Theme</p>
            <div className="grid grid-cols-3 gap-3">
              {themes.map((t) => {
                const active = t.id === pickedTheme;
                return (
                  <button
                    key={t.id}
                    onClick={() => chooseTheme(t.id)}
                    className={`relative rounded-2xl p-3 border-2 transition-all duration-200 hover:-translate-y-0.5 ${
                      active ? 'border-ink-900 shadow-soft' : 'border-ink-100 hover:border-ink-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-2">
                      <span className="w-6 h-6 rounded-lg shadow-soft" style={{ background: t.swatch }} />
                      <span className="w-5 h-5 rounded-md shadow-soft" style={{ background: t.accent }} />
                    </div>
                    <span className="block text-xs font-700 text-left">{t.name}</span>
                    {active && (
                      <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-ink-900 text-white grid place-items-center">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Light/Dark slider switch */}
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] font-800 text-ink-500 mb-3">Light / Dark</p>
            <div className="flex items-center gap-3">
              <span className={`text-sm font-700 flex items-center gap-1.5 ${!dark ? 'text-ink-900' : 'text-ink-400'}`}>
                <Sun className="w-4 h-4" /> Light
              </span>
              <button
                onClick={toggleDark}
                role="switch"
                aria-checked={dark}
                aria-label="Toggle dark mode"
                className="relative h-9 w-20 rounded-full border-2 transition-colors duration-300 shrink-0"
                style={{
                  background: dark
                    ? 'linear-gradient(90deg, #1d1f29 0%, #383b4a 100%)'
                    : 'linear-gradient(90deg, #fde68a 0%, #bae6fd 100%)',
                  borderColor: dark ? 'rgba(255,255,255,0.15)' : 'rgba(15,17,25,0.10)',
                }}
              >
                <span
                  className="absolute top-1/2 -translate-y-1/2 h-7 w-7 rounded-full grid place-items-center shadow-lift transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{
                    left: dark ? 'calc(100% - 32px)' : '4px',
                    background: dark ? '#0f172a' : '#fff7e6',
                    color: dark ? '#75e2a3' : '#f88607',
                  }}
                >
                  {dark ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                </span>
              </button>
              <span className={`text-sm font-700 flex items-center gap-1.5 ${dark ? 'text-ink-900' : 'text-ink-400'}`}>
                <Moon className="w-4 h-4" /> Dark
              </span>
            </div>
          </div>

          {/* Glassmorphism switch */}
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] font-800 text-ink-500 mb-3">Glassmorphism</p>
            <div className="flex items-center gap-3">
              <span className={`text-sm font-700 flex items-center gap-1.5 ${!glass ? 'text-ink-900' : 'text-ink-400'}`}>
                <RotateCcw className="w-4 h-4" /> Off
              </span>
              <button
                onClick={toggleGlass}
                role="switch"
                aria-checked={glass}
                aria-label="Toggle glassmorphism"
                className="relative h-9 w-20 rounded-full border-2 transition-colors duration-300 shrink-0"
                style={{
                  background: glass
                    ? 'linear-gradient(90deg, rgba(255,255,255,0.4) 0%, var(--brand-300) 100%)'
                    : 'rgba(15,17,25,0.06)',
                  borderColor: glass ? 'var(--brand-400)' : 'rgba(15,17,25,0.10)',
                }}
              >
                <span
                  className="absolute top-1/2 -translate-y-1/2 h-7 w-7 rounded-full grid place-items-center shadow-lift transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{
                    left: glass ? 'calc(100% - 32px)' : '4px',
                    background: glass ? '#ffffff' : '#cbd5e1',
                    color: glass ? 'var(--brand-600)' : '#64748b',
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                </span>
              </button>
              <span className={`text-sm font-700 flex items-center gap-1.5 ${glass ? 'text-ink-900' : 'text-ink-400'}`}>
                <Sparkles className="w-4 h-4" /> On
              </span>
            </div>
            <p className="text-xs text-ink-400 mt-2">Turning glass off replaces frosted-blur surfaces with solid colors. It makes scrolling smoother on low-end phones.</p>
          </div>
        </div>

        <div className="border-t border-ink-100 px-5 py-3 flex items-center justify-end bg-white">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-700 bg-ink-900 text-white hover:bg-ink-800 transition-colors">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
