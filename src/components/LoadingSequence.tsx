import { useEffect, useState } from 'react';

export interface LoadingStageState {
  rendererReady: boolean;
  metadataLoaded: boolean;
  embeddingsLoaded: boolean;
  projectionReady: boolean;
  sceneConstructed: boolean;
}

interface LoadingSequenceProps {
  stages: LoadingStageState;
  sampleCount: number;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  onSkip: () => void;
  onComplete: () => void;
}

const STAGE_LABELS: Array<{ key: keyof LoadingStageState; label: string }> = [
  { key: 'rendererReady', label: 'Initializing WebGL spatial renderer' },
  { key: 'metadataLoaded', label: 'Loading 22-language dataset provenance' },
  { key: 'embeddingsLoaded', label: 'Retrieving BharatGen Param 2 embeddings' },
  { key: 'projectionReady', label: 'Resolving 3D UMAP & PCA spatial coordinates' },
  { key: 'sceneConstructed', label: 'Constructing multilingual constellation field' },
];

export function LoadingSequence({
  stages,
  sampleCount,
  reducedMotion,
  onToggleReducedMotion,
  onSkip,
  onComplete,
}: LoadingSequenceProps) {
  const [visualPhase, setVisualPhase] = useState(0);

  const completedCount = STAGE_LABELS.filter((s) => stages[s.key]).length;
  const progressPct = Math.round((completedCount / STAGE_LABELS.length) * 100);
  const allReady = completedCount === STAGE_LABELS.length;

  useEffect(() => {
    if (reducedMotion) {
      setVisualPhase(4);
      return;
    }
    const t1 = window.setTimeout(() => setVisualPhase(1), 160);
    const t2 = window.setTimeout(() => setVisualPhase(2), 420);
    const t3 = window.setTimeout(() => setVisualPhase(3), 760);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (!allReady) return;
    const delay = reducedMotion ? 250 : 1400;
    const timer = window.setTimeout(() => {
      onComplete();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [allReady, reducedMotion, onComplete]);

  const currentStageText = allReady
    ? `${sampleCount} multilingual embeddings ready`
    : STAGE_LABELS[Math.min(completedCount, STAGE_LABELS.length - 1)].label;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#06070B] text-slate-100 px-6 py-10 sm:py-14"
      role="dialog"
      aria-label="Semantic Atlas initialization"
    >
      {/* Subtle deep-space spherical glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(96, 165, 250, 0.11) 0%, rgba(229, 169, 60, 0.04) 26%, rgba(6, 7, 11, 1) 70%)',
        }}
      />

      <div className="relative z-10 text-xs sm:text-sm text-slate-400 tracking-wide">
        BharatGen Param 2 Embedding · 2048-Dimensional Manifold
      </div>

      {/* Expansive Central Astrolabe & Title */}
      <div className="relative z-10 flex flex-col items-center max-w-3xl w-full text-center my-auto">
        <div className="relative w-64 h-64 sm:w-80 sm:h-80 mb-6 flex items-center justify-center">
          <svg
            viewBox="0 0 280 280"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            {/* Outer meridian rings */}
            <circle
              cx="140"
              cy="140"
              r="128"
              fill="none"
              stroke="rgba(148, 163, 184, 0.14)"
              strokeWidth="1"
              className={`transition-all duration-700 ${
                visualPhase >= 2 ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
              }`}
              style={{ transformOrigin: '140px 140px' }}
            />
            <circle
              cx="140"
              cy="140"
              r="94"
              fill="none"
              stroke="rgba(96, 165, 250, 0.22)"
              strokeWidth="1"
              strokeDasharray="4 6"
              className={`transition-all duration-700 ${
                visualPhase >= 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
              }`}
              style={{ transformOrigin: '140px 140px' }}
            />
            <ellipse
              cx="140"
              cy="140"
              rx="126"
              ry="42"
              fill="none"
              stroke="rgba(229, 169, 60, 0.24)"
              strokeWidth="1"
              transform="rotate(-18 140 140)"
              className={`transition-opacity duration-700 ${
                visualPhase >= 2 ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Emerging multilingual star nodes & native script glyphs */}
            {[
              [140, 32, '#60A5FA', 'अ'],
              [232, 82, '#E5A93C', 'മ'],
              [224, 196, '#38BDF8', 'த'],
              [112, 238, '#34D399', 'ا'],
              [48, 168, '#FB923C', 'ಬ'],
              [62, 74, '#F472B6', 'ব'],
              [184, 114, '#A3E635', 'ଓ'],
            ].map(([cx, cy, color, glyph], idx) => (
              <g
                key={idx}
                className={`transition-opacity duration-500 ${
                  visualPhase >= 2 ? 'opacity-95' : 'opacity-0'
                }`}
              >
                <line
                  x1="140"
                  y1="140"
                  x2={cx}
                  y2={cy}
                  stroke="rgba(148, 163, 184, 0.2)"
                  strokeWidth="0.9"
                />
                <circle cx={cx} cy={cy} r="4.5" fill={String(color)} />
                <text
                  x={Number(cx) + 10}
                  y={Number(cy) + 4}
                  fill="rgba(226, 232, 240, 0.72)"
                  fontSize="13"
                >
                  {glyph}
                </text>
              </g>
            ))}

            {/* Central luminous singularity */}
            <circle
              cx="140"
              cy="140"
              r={visualPhase >= 1 ? 9 : 4}
              fill="#F8FAFC"
              className="transition-all duration-500"
            />
            <circle
              cx="140"
              cy="140"
              r="28"
              fill="rgba(229, 169, 60, 0.14)"
              className={`transition-opacity duration-500 ${
                visualPhase >= 1 ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </svg>
        </div>

        <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-semibold tracking-tight text-slate-50 mb-4">
          Semantic Atlas
        </h1>
        <p className="text-base sm:text-xl text-slate-300 max-w-xl leading-relaxed">
          22 languages. Countless meanings. One semantic universe.
        </p>
      </div>

      {/* Unboxed Hairline Initialization Strip at Bottom */}
      <div className="relative z-10 w-full max-w-2xl border-t border-white/10 pt-5 space-y-4">
        <div className="flex items-center justify-between text-sm font-mono tabular-nums">
          <span className="text-slate-200">{currentStageText}</span>
          <span className="text-[#E5A93C] font-semibold">{progressPct}%</span>
        </div>

        <div className="h-[2px] w-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-[#E5A93C] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
            {STAGE_LABELS.map((stage, i) => (
              <span
                key={stage.key}
                className={stages[stage.key] ? 'text-slate-200' : 'text-slate-500'}
              >
                {i + 1}. {stage.label.split(' ').slice(0, 2).join(' ')}
                {stages[stage.key] ? ' ✓' : ''}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={onToggleReducedMotion}
              className="text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              aria-pressed={reducedMotion}
            >
              Reduced Motion: {reducedMotion ? 'On' : 'Off'}
            </button>

            <button
              type="button"
              onClick={onSkip}
              className="px-5 py-2 rounded-md bg-[#E5A93C] text-slate-950 text-sm font-semibold hover:bg-[#eab654] transition-colors cursor-pointer"
            >
              {allReady ? 'Enter Universe' : 'Skip Intro'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
