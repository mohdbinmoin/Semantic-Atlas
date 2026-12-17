import { useMemo, useRef, useState } from 'react';
import {
  Compass,
  Eye,
  GitBranch,
  Maximize2,
  Orbit,
  RotateCcw,
  Search,
  Send,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  HydratedCorpusSample,
  PointSizeMode,
  ProjectionMode,
  ScheduledLanguageId,
  SubjectDomain,
} from '../types/atlas';
import { detectScriptLanguageHint, getLanguageMeta } from '../lib/languages';
import { decodeBase64Float32, encodeFloat32Base64, findNearestNeighbours, projectPointIntoSpace } from '../lib/math';
import { SemanticUniverseCanvas, type UniverseCanvasHandle } from './SemanticUniverseCanvas';
import { SampleInspectorPanel } from './SampleInspectorPanel';
import { LanguageMatrixPicker } from './ObservatoryControls';

interface UniverseViewProps {
  samples: HydratedCorpusSample[];
  selectedSample: HydratedCorpusSample | null;
  bridgeSourceId: string | null;
  bridgeTargetIds: string[];
  projectionMode: ProjectionMode;
  pointSizeMode: PointSizeMode;
  showEdges: boolean;
  reducedMotion: boolean;
  languageFilter: ScheduledLanguageId | 'all';
  subjectFilter: SubjectDomain | 'all';
  onChangeLanguageFilter: (lang: ScheduledLanguageId | 'all') => void;
  onChangeSubjectFilter: (subj: SubjectDomain | 'all') => void;
  onChangeProjectionMode: (mode: ProjectionMode) => void;
  onToggleEdges: () => void;
  onSelectSample: (sample: HydratedCorpusSample | null) => void;
  onAddLiveSample: (sample: HydratedCorpusSample) => void;
  onLaunchBridge: (sample: HydratedCorpusSample) => void;
  onRendererReady: () => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

const CONSTELLATION_DOMAINS: Array<{ id: SubjectDomain; short: string }> = [
  { id: 'Education', short: 'Education' },
  { id: 'Science', short: 'Science' },
  { id: 'Agriculture', short: 'Agriculture' },
  { id: 'Technology', short: 'Digital Infra' },
  { id: 'Environment', short: 'Environment' },
  { id: 'Literature', short: 'Literature' },
  { id: 'History', short: 'History' },
  { id: 'Culture', short: 'Culture' },
];

export function UniverseView({
  samples,
  selectedSample,
  bridgeSourceId,
  bridgeTargetIds,
  projectionMode,
  pointSizeMode,
  showEdges,
  reducedMotion,
  languageFilter,
  subjectFilter,
  onChangeLanguageFilter,
  onChangeSubjectFilter,
  onChangeProjectionMode,
  onToggleEdges,
  onSelectSample,
  onAddLiveSample,
  onLaunchBridge,
  onRendererReady,
  searchInputRef,
}: UniverseViewProps) {
  const canvasRef = useRef<UniverseCanvasHandle | null>(null);
  const viewWrapRef = useRef<HTMLDivElement | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showLabels, setShowLabels] = useState(true);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [probeOpen, setProbeOpen] = useState(false);
  const [probeText, setProbeText] = useState('');
  const [probeLoading, setProbeLoading] = useState(false);
  const [probeError, setProbeError] = useState<string | null>(null);

  const filteredIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const isFiltering =
      languageFilter !== 'all' || subjectFilter !== 'all' || q.length > 0;
    if (!isFiltering) return null;

    const set = new Set<string>();
    for (const s of samples) {
      if (languageFilter !== 'all' && s.language !== languageFilter) continue;
      if (subjectFilter !== 'all' && s.subject !== subjectFilter) continue;
      if (q) {
        const langName = getLanguageMeta(s.language).name.toLowerCase();
        const hay = `${s.text.toLowerCase()} ${langName} ${s.subject.toLowerCase()}`;
        if (!hay.includes(q)) continue;
      }
      set.add(s.id);
    }
    return set;
  }, [samples, languageFilter, subjectFilter, searchQuery]);

  const highlightedIds = useMemo(() => {
    const set = new Set<string>();
    if (bridgeSourceId) set.add(bridgeSourceId);
    for (const id of bridgeTargetIds) set.add(id);
    return set;
  }, [bridgeSourceId, bridgeTargetIds]);

  const visibleCount = filteredIds ? filteredIds.size : samples.length;

  const handleToggleFullscreen = () => {
    const el = viewWrapRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleSelectConstellation = (subj: SubjectDomain | 'all') => {
    onChangeSubjectFilter(subj);
    canvasRef.current?.focusSubject(subj);
  };

  const handleProbeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = probeText.trim();
    if (!trimmed) return;
    setProbeError(null);

    const exact = samples.find((s) => s.text.trim() === trimmed);
    if (exact) {
      onSelectSample(exact);
      setProbeText('');
      setProbeOpen(false);
      setTimeout(() => canvasRef.current?.focusSample(exact.id), 120);
      return;
    }

    setProbeLoading(true);
    try {
      const res = await fetch('/api/embed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: [trimmed], dimensions: 2048 }),
      });
      const json = await res.json();
      if (!res.ok) {
        setProbeError(json.error || 'Unable to compute Param 2 vector.');
        setProbeLoading(false);
        return;
      }
      const item = json.results[0];
      const vec = decodeBase64Float32(item.embeddingBase64);
      const umapPt = projectPointIntoSpace(vec, samples, 'umap3d', 6);
      const pcaPt = projectPointIntoSpace(vec, samples, 'pca3d', 6);
      const matches = findNearestNeighbours(vec, samples, 3);
      const detectedLang =
        languageFilter !== 'all'
          ? languageFilter
          : detectScriptLanguageHint(trimmed).candidateLanguages[0] || 'hi';
      const liveSample: HydratedCorpusSample = {
        id: `live-thought-${Date.now()}`,
        text: trimmed,
        language: detectedLang,
        subject: (matches[0]?.item.subject || 'Everyday communication') as SubjectDomain,
        conceptId: 'live_user_thought',
        datasetId: 'live-session',
        source: item.cached ? 'Cached Session / Corpus' : 'Live BharatGen Param 2 API',
        version: 'live',
        license: 'User Input',
        verificationStatus: 'curated_demo',
        origin: item.cached ? 'cached_param2' : 'live_param2_api',
        modelId: item.modelId || 'bharatgenai/Param2-Embedding-1.4B',
        dimension: item.dimension || 2048,
        umap3d: umapPt,
        pca3d: pcaPt,
        clusterKmeans: matches[0]?.item.clusterKmeans ?? 0,
        clusterDbscan: matches[0]?.item.clusterDbscan ?? -1,
        localDensity: matches[0] ? Math.max(0.2, matches[0].cosineSimilarity) : 0.5,
        embeddingBase64: encodeFloat32Base64(vec),
        vector: vec,
        isLiveUserThought: true,
        projectionMethod: 'local_knn_approximation',
      };
      onAddLiveSample(liveSample);
      onSelectSample(liveSample);
      setProbeText('');
      setProbeOpen(false);
      setTimeout(() => canvasRef.current?.focusSample(liveSample.id), 120);
    } catch {
      setProbeError('Network error contacting Param 2 server endpoint.');
    } finally {
      setProbeLoading(false);
    }
  };

  return (
    <div ref={viewWrapRef} className="relative w-full h-screen pt-16 bg-[#06070B] overflow-hidden">
      {/* Full-Viewport 3D Semantic Universe Stage */}
      <SemanticUniverseCanvas
        ref={canvasRef}
        samples={samples}
        selectedSampleId={selectedSample?.id ?? null}
        highlightedIds={highlightedIds}
        bridgeSourceId={bridgeSourceId}
        bridgeTargetIds={bridgeTargetIds}
        filteredIds={filteredIds}
        projectionMode={projectionMode}
        pointSizeMode={pointSizeMode}
        showEdges={showEdges}
        showLabels={showLabels}
        autoOrbit={autoOrbit}
        reducedMotion={reducedMotion}
        onSelectSample={(s) => onSelectSample(s)}
        onRendererReady={onRendererReady}
      />

      {/* Top-Left Observatory Telemetry & Constellation Jump Rail */}
      <div className="fixed top-20 left-5 sm:left-7 z-20 max-w-[calc(100vw-88px)] space-y-3 pointer-events-none">
        <div className="pointer-events-auto inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-mono tabular-nums text-slate-300">
          <span className="text-slate-50 font-semibold">
            {visibleCount} / {samples.length} vectors
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span>Param 2 (2048-d)</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-[#E5A93C]">
            {projectionMode === 'umap3d' ? 'UMAP 3D' : 'PCA 3D'}
          </span>
        </div>

        {/* Interactive Constellation Jump Strip (flies camera straight to topic region) */}
        <div
          className="pointer-events-auto hidden md:flex items-center gap-1.5"
          role="group"
          aria-label="Fly camera to semantic constellation"
        >
          <button
            type="button"
            onClick={() => handleSelectConstellation('all')}
            className={`px-3 py-1.5 rounded border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              subjectFilter === 'all'
                ? 'border-[#E5A93C] bg-[#0D1017]/95 text-[#E5A93C]'
                : 'border-white/10 bg-[#0A0D14]/85 text-slate-300 hover:border-white/25 hover:text-white'
            }`}
          >
            All
          </button>
          {CONSTELLATION_DOMAINS.map((c) => {
            const active = subjectFilter === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectConstellation(active ? 'all' : c.id)}
                className={`px-3 py-1.5 rounded border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'border-[#E5A93C] bg-[#0D1017]/95 text-[#E5A93C]'
                    : 'border-white/10 bg-[#0A0D14]/85 text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {c.short}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right-Edge Vertical Observatory Instrument Strip */}
      <div
        className={`fixed top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1.5 transition-all ${
          selectedSample ? 'right-4 sm:right-[456px]' : 'right-4 sm:right-6'
        }`}
        role="toolbar"
        aria-label="3D Observatory camera and lens instruments"
      >
        {/* Manifold Switch */}
        <button
          type="button"
          onClick={() =>
            onChangeProjectionMode(projectionMode === 'umap3d' ? 'pca3d' : 'umap3d')
          }
          title={`Switch manifold (currently ${projectionMode.toUpperCase()})`}
          aria-label="Toggle UMAP 3D or PCA 3D manifold"
          className="w-11 h-11 rounded-md border border-white/15 bg-[#0A0D14]/95 text-xs font-mono font-semibold text-[#E5A93C] hover:border-[#E5A93C] flex items-center justify-center cursor-pointer"
        >
          {projectionMode === 'umap3d' ? 'UMAP' : 'PCA'}
        </button>

        <button
          type="button"
          onClick={() => setShowLabels((v) => !v)}
          aria-pressed={showLabels}
          title="Toggle native script constellation labels"
          aria-label="Toggle native script labels"
          className={`w-11 h-11 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
            showLabels
              ? 'border-[#E5A93C]/60 bg-[#0D1017]/95 text-[#E5A93C]'
              : 'border-white/15 bg-[#0A0D14]/95 text-slate-400 hover:text-white'
          }`}
        >
          <Eye className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleEdges}
          aria-pressed={showEdges}
          title="Toggle nearest-neighbour constellation filaments"
          aria-label="Toggle constellation lines"
          className={`w-11 h-11 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
            showEdges
              ? 'border-[#60A5FA]/60 bg-[#0D1017]/95 text-[#60A5FA]'
              : 'border-white/15 bg-[#0A0D14]/95 text-slate-400 hover:text-white'
          }`}
        >
          <GitBranch className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setAutoOrbit((v) => !v)}
          aria-pressed={autoOrbit}
          title="Toggle gentle celestial auto-orbit"
          aria-label="Toggle auto-orbit"
          className={`w-11 h-11 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
            autoOrbit
              ? 'border-[#E5A93C]/60 bg-[#0D1017]/95 text-[#E5A93C]'
              : 'border-white/15 bg-[#0A0D14]/95 text-slate-400 hover:text-white'
          }`}
        >
          <Orbit className="w-4 h-4" />
        </button>

        <div className="my-0.5 border-t border-white/10" />

        <button
          type="button"
          onClick={() => canvasRef.current?.zoomBy(0.78)}
          title="Zoom in"
          aria-label="Zoom in"
          className="w-11 h-11 rounded-md border border-white/15 bg-[#0A0D14]/95 text-slate-200 hover:border-white/40 hover:text-white flex items-center justify-center cursor-pointer"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => canvasRef.current?.zoomBy(1.28)}
          title="Zoom out"
          aria-label="Zoom out"
          className="w-11 h-11 rounded-md border border-white/15 bg-[#0A0D14]/95 text-slate-200 hover:border-white/40 hover:text-white flex items-center justify-center cursor-pointer"
        >
          <ZoomOut className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            onChangeSubjectFilter('all');
            canvasRef.current?.resetView();
          }}
          title="Reset orbit view (R)"
          aria-label="Reset camera view"
          className="w-11 h-11 rounded-md border border-white/15 bg-[#0A0D14]/95 text-slate-200 hover:border-white/40 hover:text-white flex items-center justify-center cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={handleToggleFullscreen}
          title="Toggle fullscreen"
          aria-label="Toggle fullscreen"
          className="hidden sm:flex w-11 h-11 rounded-md border border-white/15 bg-[#0A0D14]/95 text-slate-200 hover:border-white/40 hover:text-white items-center justify-center cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom-Left Observatory Command Deck: 22-Script Picker + Live Search + Thought Probe */}
      <div className="fixed bottom-16 md:bottom-6 left-4 sm:left-7 z-20 flex flex-col gap-2.5 max-w-[calc(100vw-80px)] sm:max-w-2xl">
        {probeOpen && (
          <form
            onSubmit={handleProbeSubmit}
            className="rounded-md border border-[#E5A93C]/50 bg-[#0A0D14]/95 p-4 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-100">
                Project a sentence directly into the 3D universe (Param 2 2048-d)
              </span>
              <button
                type="button"
                onClick={() => setProbeOpen(false)}
                aria-label="Close live thought probe"
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={probeText}
                onChange={(e) => setProbeText(e.target.value)}
                placeholder="Type or paste in Malayalam, Hindi, Tamil, Urdu, Santali, English..."
                className="flex-1 rounded-md border border-white/15 bg-[#06070B] px-3.5 py-2.5 text-base text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#E5A93C] indic-text"
              />
              <button
                type="submit"
                disabled={probeLoading || !probeText.trim()}
                className="px-5 py-2.5 rounded-md bg-[#E5A93C] text-slate-950 text-sm font-semibold hover:bg-[#eab654] disabled:opacity-50 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {probeLoading ? 'Embedding…' : 'Project Star'}
              </button>
            </div>
            {probeError && (
              <p className="text-xs text-amber-300">{probeError}</p>
            )}
          </form>
        )}

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          {/* Interactive Native-Script 22-Language Matrix Picker */}
          <div className="w-56 sm:w-64 shrink-0">
            <LanguageMatrixPicker
              value={languageFilter}
              allowAll
              allLabel="All 22 Languages + EN"
              onChange={(lang) => onChangeLanguageFilter(lang)}
              ariaLabel="Filter universe by Indian scheduled language"
              compact
            />
          </div>

          {/* Real-time Script & Meaning Search */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search scripts or topics…"
              aria-label="Search samples in universe"
              className="w-full pl-10 pr-3.5 py-2 rounded-md border border-white/15 bg-[#0D1017] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#E5A93C]"
            />
          </div>

          {/* Inline Live Thought Probe Toggle */}
          <button
            type="button"
            onClick={() => setProbeOpen((v) => !v)}
            aria-expanded={probeOpen}
            className="px-4 py-2 rounded-md border border-[#E5A93C]/50 bg-[#0D1017] text-sm font-medium text-[#E5A93C] hover:bg-[#E5A93C] hover:text-slate-950 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>Probe Thought</span>
          </button>
        </div>
      </div>

      {/* Selected Sample Inspection Architectural Drawer */}
      {selectedSample && (
        <SampleInspectorPanel
          sample={selectedSample}
          corpus={samples}
          projectionMode={projectionMode}
          onClose={() => onSelectSample(null)}
          onSelectSample={(s) => onSelectSample(s)}
          onFocusSample={(id) => canvasRef.current?.focusSample(id)}
          onLaunchBridge={onLaunchBridge}
        />
      )}
    </div>
  );
}
