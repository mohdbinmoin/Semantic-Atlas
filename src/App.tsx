import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ApiStatusResponse,
  AppSection,
  CorpusPayload,
  HydratedCorpusSample,
  PointSizeMode,
  ProjectionMode,
  ScheduledLanguageId,
  SubjectDomain,
} from './types/atlas';
import { decodeBase64Float32 } from './lib/math';
import { LoadingSequence, type LoadingStageState } from './components/LoadingSequence';
import { TopNav } from './components/TopNav';
import { UniverseView } from './components/UniverseView';
import { CrossLanguagePortal } from './components/CrossLanguagePortal';
import { ExperimentLab } from './components/ExperimentLab';
import { ClusterExplorer } from './components/ClusterExplorer';
import { DatasetEvaluationView } from './components/DatasetEvaluationView';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const [showIntro, setShowIntro] = useState(!autostart);
  const [reducedMotion, setReducedMotion] = useState(Boolean(prefersReduced));
  const [stages, setStages] = useState<LoadingStageState>({
    rendererReady: false,
    metadataLoaded: false,
    embeddingsLoaded: false,
    projectionReady: false,
    sceneConstructed: false,
  });

  const [payload, setPayload] = useState<CorpusPayload | null>(null);
  const [corpus, setCorpus] = useState<HydratedCorpusSample[]>([]);
  const [apiStatus, setApiStatus] = useState<ApiStatusResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<AppSection>('universe');
  const [selectedSample, setSelectedSample] = useState<HydratedCorpusSample | null>(null);
  const [bridgeSourceId, setBridgeSourceId] = useState<string | null>(null);
  const [bridgeTargetIds, setBridgeTargetIds] = useState<string[]>([]);
  const [bridgeInitText, setBridgeInitText] = useState<string | undefined>(undefined);
  const [bridgeInitLang, setBridgeInitLang] = useState<ScheduledLanguageId | undefined>(undefined);

  const [languageFilter, setLanguageFilter] = useState<ScheduledLanguageId | 'all'>('all');
  const [subjectFilter, setSubjectFilter] = useState<SubjectDomain | 'all'>('all');
  const [projectionMode, setProjectionMode] = useState<ProjectionMode>('umap3d');
  const [pointSizeMode, setPointSizeMode] = useState<PointSizeMode>('density');
  const [showEdges, setShowEdges] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/status');
      if (res.ok) {
        const json = (await res.json()) as ApiStatusResponse;
        setApiStatus(json);
      }
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [corpusRes, statusRes] = await Promise.all([
          fetch('/api/corpus'),
          fetch('/api/status'),
        ]);
        if (!corpusRes.ok) {
          throw new Error(`Failed to fetch semantic corpus (${corpusRes.status})`);
        }
        const data = (await corpusRes.json()) as CorpusPayload;
        if (cancelled) return;

        setPayload(data);
        setStages((prev) => ({ ...prev, metadataLoaded: true }));

        if (statusRes.ok) {
          const st = (await statusRes.json()) as ApiStatusResponse;
          if (!cancelled) setApiStatus(st);
        }

        const hydrated: HydratedCorpusSample[] = data.samples.map((s) => ({
          ...s,
          vector: decodeBase64Float32(s.embeddingBase64),
        }));

        if (cancelled) return;
        setCorpus(hydrated);
        setStages((prev) => ({
          ...prev,
          embeddingsLoaded: true,
          projectionReady: true,
          sceneConstructed: true,
        }));
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load Semantic Atlas.');
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRendererReady = useCallback(() => {
    setStages((prev) => ({ ...prev, rendererReady: true }));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (e.key === 'Escape') {
        setSettingsOpen(false);
        setSelectedSample(null);
        return;
      }
      if (inInput) return;

      if (e.key === '/') {
        e.preventDefault();
        setActiveSection('universe');
        setTimeout(() => searchInputRef.current?.focus(), 50);
      } else if (e.key === '1') setActiveSection('universe');
      else if (e.key === '2') setActiveSection('bridge');
      else if (e.key === '3') setActiveSection('experiments');
      else if (e.key === '4') setActiveSection('clusters');
      else if (e.key === '5') setActiveSection('dataset');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleAddLiveSample = (newSample: HydratedCorpusSample) => {
    setCorpus((prev) => {
      const exists = prev.some((p) => p.id === newSample.id);
      return exists ? prev : [...prev, newSample];
    });
  };

  const handleLaunchLiveThought = (newSample: HydratedCorpusSample) => {
    handleAddLiveSample(newSample);
    setSelectedSample(newSample);
    setBridgeSourceId(null);
    setBridgeTargetIds([]);
    setLanguageFilter('all');
    setSubjectFilter('all');
    setActiveSection('universe');
  };

  const handleShowBridgeInUniverse = (sourceId: string | null, targetIds: string[]) => {
    setBridgeSourceId(sourceId);
    setBridgeTargetIds(targetIds);
    const src = corpus.find((s) => s.id === sourceId) ?? null;
    if (src) setSelectedSample(src);
    setActiveSection('universe');
  };

  const handleLaunchBridgeFromSample = (sample: HydratedCorpusSample) => {
    setBridgeInitText(sample.text);
    setBridgeInitLang(sample.language);
    setActiveSection('bridge');
  };

  const handleInspectSampleInUniverse = (sample: HydratedCorpusSample) => {
    setBridgeSourceId(null);
    setBridgeTargetIds([]);
    setSelectedSample(sample);
    setActiveSection('universe');
  };

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#06070B] text-slate-200 flex items-center justify-center p-6">
        <div className="max-w-md border-t border-rose-500/40 pt-6 text-center space-y-2">
          <h1 className="font-display text-xl font-semibold text-slate-50">
            Corpus Initialization Failed
          </h1>
          <p className="text-sm text-slate-400">{loadError}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-[#06070B] text-slate-100"
      data-app-state={showIntro ? 'loading-intro' : activeSection}
    >
      {showIntro && (
        <LoadingSequence
          stages={stages}
          sampleCount={corpus.length}
          reducedMotion={reducedMotion}
          onToggleReducedMotion={() => setReducedMotion((v) => !v)}
          onSkip={() => setShowIntro(false)}
          onComplete={() => setShowIntro(false)}
        />
      )}

      <TopNav
        activeSection={activeSection}
        onNavigate={(section) => {
          setActiveSection(section);
          if (section !== 'universe') {
            setBridgeSourceId(null);
            setBridgeTargetIds([]);
          }
        }}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main>
        {activeSection === 'universe' && (
          <UniverseView
            samples={corpus}
            selectedSample={selectedSample}
            bridgeSourceId={bridgeSourceId}
            bridgeTargetIds={bridgeTargetIds}
            projectionMode={projectionMode}
            pointSizeMode={pointSizeMode}
            showEdges={showEdges}
            reducedMotion={reducedMotion}
            languageFilter={languageFilter}
            subjectFilter={subjectFilter}
            onChangeLanguageFilter={setLanguageFilter}
            onChangeSubjectFilter={setSubjectFilter}
            onChangeProjectionMode={setProjectionMode}
            onToggleEdges={() => setShowEdges((v) => !v)}
            onSelectSample={setSelectedSample}
            onAddLiveSample={handleAddLiveSample}
            onLaunchBridge={handleLaunchBridgeFromSample}
            onRendererReady={handleRendererReady}
            searchInputRef={searchInputRef}
          />
        )}

        {activeSection === 'bridge' && payload && (
          <CrossLanguagePortal
            corpus={corpus}
            initialSentence={bridgeInitText}
            initialLanguage={bridgeInitLang}
            apiConfigured={Boolean(apiStatus?.apiConfigured)}
            onShowBridgeInUniverse={handleShowBridgeInUniverse}
          />
        )}

        {activeSection === 'experiments' && payload && (
          <ExperimentLab
            corpus={corpus}
            payload={payload}
            apiConfigured={Boolean(apiStatus?.apiConfigured)}
            onLaunchLiveThought={handleLaunchLiveThought}
            onInspectInUniverse={handleInspectSampleInUniverse}
          />
        )}

        {activeSection === 'clusters' && (
          <ClusterExplorer
            corpus={corpus}
            onInspectSample={handleInspectSampleInUniverse}
          />
        )}

        {(activeSection === 'dataset' || activeSection === 'about') && payload && (
          <DatasetEvaluationView
            corpus={corpus}
            payload={payload}
            apiStatus={apiStatus}
            initialSubTab={activeSection === 'about' ? 'architecture' : 'benchmarks'}
            onFilterLanguageInUniverse={(lang) => {
              setLanguageFilter(lang);
              setActiveSection('universe');
            }}
            onInspectSample={handleInspectSampleInUniverse}
          />
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        reducedMotion={reducedMotion}
        onToggleReducedMotion={() => setReducedMotion((v) => !v)}
        showEdges={showEdges}
        onToggleEdges={() => setShowEdges((v) => !v)}
        projectionMode={projectionMode}
        onChangeProjectionMode={setProjectionMode}
        pointSizeMode={pointSizeMode}
        onChangePointSizeMode={setPointSizeMode}
        apiStatus={apiStatus}
        onRefreshStatus={fetchStatus}
      />
    </div>
  );
}
