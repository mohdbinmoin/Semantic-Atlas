import type { AppSection } from '../types/atlas';

interface TopNavProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onOpenSettings: () => void;
}

const NAV_ITEMS: Array<{ id: AppSection; label: string; shortLabel: string }> = [
  { id: 'universe', label: 'Universe', shortLabel: 'Universe' },
  { id: 'bridge', label: 'Language Bridge', shortLabel: 'Bridge' },
  { id: 'experiments', label: 'Experiment Lab', shortLabel: 'Lab' },
  { id: 'clusters', label: 'Clusters', shortLabel: 'Clusters' },
  { id: 'dataset', label: 'Model & Data', shortLabel: 'Model' },
];

export function TopNav({
  activeSection,
  onNavigate,
  onOpenSettings,
}: TopNavProps) {
  const effectiveActive: AppSection = activeSection === 'about' ? 'dataset' : activeSection;

  return (
    <>
      {/* Strict 3-Zone Top Bar Contract: [Brand] — [5 single-line nav links] — [1 primary action] */}
      <header className="fixed top-0 left-0 right-0 z-30 h-16 border-b border-white/10 bg-[#06070B]/95 px-5 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('universe')}
          className="font-display text-xl font-semibold tracking-tight text-slate-50 hover:text-[#E5A93C] transition-colors whitespace-nowrap shrink-0 text-left cursor-pointer"
        >
          Semantic Atlas
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-[15px] font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const active = effectiveActive === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-slate-50'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-[15px] h-[2px] bg-[#E5A93C]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary observatory action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="px-4 py-2 rounded-md border border-white/15 bg-[#0D1017] text-sm font-medium text-slate-200 hover:border-[#E5A93C]/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            API & Settings
          </button>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar (<= 56px tall) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 border-t border-white/10 bg-[#06070B]/95 px-2 flex items-center justify-around"
      >
        {NAV_ITEMS.map((item) => {
          const active = effectiveActive === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`px-3 py-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'text-[#E5A93C] border-b-2 border-[#E5A93C] rounded-none'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              {item.shortLabel}
            </button>
          );
        })}
      </nav>
    </>
  );
}
