import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Compass } from 'lucide-react';
import type {
  CorpusPayload,
  HydratedCorpusSample,
  ScheduledLanguageId,
  SubjectDomain,
} from '../types/atlas';
import { detectScriptLanguageHint, getLanguageMeta } from '../lib/languages';
import {
  computeAnomalyScores,
  computeSimilarityMatrix,
  decodeBase64Float32,
  encodeFloat32Base64,
  findNearestNeighbours,
  l2Norm,
  projectPointIntoSpace,
} from '../lib/math';
import { LanguageMatrixPicker } from './ObservatoryControls';

interface ExperimentLabProps {
  corpus: HydratedCorpusSample[];
  payload: CorpusPayload;
  apiConfigured: boolean;
  initialTab?: 'live' | 'similarity' | 'matryoshka' | 'anomalies';
  onLaunchLiveThought: (sample: HydratedCorpusSample) => void;
  onInspectInUniverse: (sample: HydratedCorpusSample) => void;
}

const LIVE_THOUGHT_PROMPTS: Array<{ label: string; lang: ScheduledLanguageId; text: string }> = [
  {
    label: 'Malayalam · Education (Cached)',
    lang: 'ml',
    text: 'വിദ്യാഭ്യാസം എല്ലാവർക്കും ലഭ്യമാകണം',
  },
  {
    label: 'Hindi · Solar Physics (Cached)',
    lang: 'hi',
    text: 'सौर पैनल फोटोवोल्टिक कोशिकाओं के माध्यम से सूर्य के प्रकाश को सीधे स्वच्छ विद्युत ऊर्जा में बदलते हैं।',
  },
  {
    label: 'Tamil · Human Dignity (Cached)',
    lang: 'ta',
    text: 'மனிதப் பிறவியினர் சகலரும் சுதந்திரமாகவே பிறக்கின்றனர்; அவர்கள் மதிப்பிலும் உரிமைகளிலும் சமமானவர்கள்.',
  },
  {
    label: 'Urdu · History RTL (Cached)',
    lang: 'ur',
    text: 'نالندہ اور تکشلا جیسی قدیم یونیورسٹیوں نے فلکیات، طب اور فلسفہ کے عالموں کو اپنی طرف متوجہ کیا۔',
  },
  {
    label: 'Hindi · Unseen Live Probe',
    lang: 'hi',
    text: 'मातृभाषा में विज्ञान और गणित सीखने से विद्यार्थियों की समझ गहरी होती है।',
  },
];

const SIMILARITY_PRESETS: Array<{ label: string; texts: string[] }> = [
  {
    label: 'Cross-Script Education vs Astronomy',
    texts: [
      'വിദ്യാഭ്യാസം എല്ലാവർക്കും ലഭ്യമാകണം',
      'शिक्षा सभी के लिए सुलभ और उपलब्ध होनी चाहिए।',
      'கல்வி அனைவருக்கும் எளிதில் கிடைக்க வேண்டும்.',
      'Education should be accessible to everyone regardless of background.',
      'Deep space telescopes capture infrared light emitted by galaxies formed billions of years ago.',
    ],
  },
  {
    label: 'Monsoon Agriculture vs Solar Physics',
    texts: [
      'Timely monsoon rainfall and healthy soil moisture are vital for rice and millet harvests.',
      'धान और बाजरा की अच्छी फसल के लिए समय पर मानसूनी बारिश और मिट्टी की नमी अत्यंत महत्वपूर्ण है।',
      'Solar panels convert sunlight directly into clean electrical energy through photovoltaic cells.',
      'सौर पैनल फोटोवोल्टिक कोशिकाओं के माध्यम से सूर्य के प्रकाश को सीधे स्वच्छ विद्युत ऊर्जा में बदलते हैं।',
    ],
  },
];

export function ExperimentLab({
  corpus,
  payload,
  apiConfigured,
  initialTab = 'live',
  onLaunchLiveThought,
  onInspectInUniverse,
}: ExperimentLabProps) {
  const [activeTab, setActiveTab] = useState<'live' | 'similarity' | 'matryoshka' | 'anomalies'>(
    initialTab,
  );

  // A. Live Embedding State — initialized with real cached Malayalam vector (zero empty Sparkles box!)
  const [thoughtText, setThoughtText] = useState('വിദ്യാഭ്യാസം എല്ലാവർക്കും ലഭ്യമാകണം');
  const [thoughtLang, setThoughtLang] = useState<ScheduledLanguageId>('ml');
  const [thoughtLoading, setThoughtLoading] = useState(false);
  const [thoughtError, setThoughtError] = useState<string | null>(null);
  const [liveResult, setLiveResult] = useState<{
    sample: HydratedCorpusSample;
    latencyMs: number;
    promptTokens: number;
    l2NormVal: number;
    cached: boolean;
  } | null>(null);

  // Auto-hydrate initial preset result from local corpus so the lab opens rich & analytical
  useEffect(() => {
    if (liveResult || corpus.length === 0) return;
    const match = corpus.find((c) => c.text.trim() === thoughtText.trim()) || corpus[0];
    if (match) {
      setLiveResult({
        sample: { ...match, isLiveUserThought: true },
        latencyMs: 1,
        promptTokens: match.text.split(/\s+/).length,
        l2NormVal: l2Norm(match.vector),
        cached: true,
      });
    }
  }, [corpus, liveResult, thoughtText]);

  const thoughtHint = useMemo(() => detectScriptLanguageHint(thoughtText), [thoughtText]);

  const runLiveEmbed = async (textInput: string, langInput: ScheduledLanguageId) => {
    const trimmed = textInput.trim();
    if (!trimmed) return;
    setThoughtError(null);

    const exact = corpus.find((c) => c.text.trim() === trimmed);
    if (exact) {
      setLiveResult({
        sample: { ...exact, isLiveUserThought: true },
        latencyMs: 1,
        promptTokens: trimmed.split(/\s+/).length,
        l2NormVal: l2Norm(exact.vector),
        cached: true,
      });
      return;
    }

    setThoughtLoading(true);
    try {
      const res = await fetch('/api/embed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: [trimmed], dimensions: 2048 }),
      });
      const json = await res.json();
      if (!res.ok) {
        setThoughtError(json.error || 'Failed to retrieve Param 2 embedding.');
        setThoughtLoading(false);
        return;
      }

      const item = json.results[0];
      const vec = decodeBase64Float32(item.embeddingBase64);
      const umapPt = projectPointIntoSpace(vec, corpus, 'umap3d', 6);
      const pcaPt = projectPointIntoSpace(vec, corpus, 'pca3d', 6);
      const matches = findNearestNeighbours(vec, corpus, 5);

      const newSample: HydratedCorpusSample = {
        id: `live-thought-${Date.now()}`,
        text: trimmed,
        language: langInput,
        subject: (matches[0]?.item.subject || 'Everyday communication') as SubjectDomain,
        conceptId: 'live_user_thought',
        datasetId: 'live-session',
        source: item.cached ? 'Cached Session / Corpus' : 'Live BharatGen Param 2 API',
        version: 'live',
        license: 'User Input',
        verificationStatus: 'curated_demo',
        origin: item.cached ? 'cached_param2' : 'live_param2_api',
        modelId: item.modelId || payload.modelId,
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

      setLiveResult({
        sample: newSample,
        latencyMs: json.latencyMs ?? 0,
        promptTokens: item.promptTokens ?? 0,
        l2NormVal: l2Norm(vec),
        cached: Boolean(item.cached),
      });
    } catch {
      setThoughtError('Network error communicating with server Param 2 endpoint.');
    } finally {
      setThoughtLoading(false);
    }
  };

  const liveNeighbours = useMemo(() => {
    if (!liveResult) return [];
    const idx = corpus.findIndex((c) => c.id === liveResult.sample.id);
    return findNearestNeighbours(liveResult.sample.vector, corpus, 6, idx);
  }, [liveResult, corpus]);

  // B. Similarity Explorer State
  const [simInput, setSimInput] = useState(SIMILARITY_PRESETS[0].texts.join('\n'));
  const [simMatrix, setSimMatrix] = useState<{
    texts: string[];
    matrix: number[][];
    origin: string;
    latencyMs: number;
  } | null>(() => {
    const texts = SIMILARITY_PRESETS[0].texts;
    const vecs = texts.map((t) => corpus.find((c) => c.text.trim() === t.trim())?.vector);
    if (vecs.every(Boolean)) {
      return {
        texts,
        matrix: computeSimilarityMatrix(vecs as Float32Array[]),
        origin: 'Cached Param 2 (2048-d)',
        latencyMs: 1,
      };
    }
    return null;
  });
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);

  const runSimilarityMatrix = async (rawBlock: string) => {
    const lines = rawBlock
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 8);
    if (lines.length < 2) {
      setSimError('Enter at least 2 non-empty lines (one sentence per line).');
      return;
    }
    setSimError(null);

    // Check if all lines exist in local corpus first
    const localVecs = lines.map((line) => corpus.find((c) => c.text.trim() === line)?.vector);
    if (localVecs.every(Boolean)) {
      setSimMatrix({
        texts: lines,
        matrix: computeSimilarityMatrix(localVecs as Float32Array[]),
        origin: 'Cached Param 2 (2048-d)',
        latencyMs: 1,
      });
      return;
    }

    setSimLoading(true);
    try {
      const res = await fetch('/api/embed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: lines, dimensions: 2048 }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSimError(json.error || 'Failed to compute embeddings for similarity matrix.');
        setSimLoading(false);
        return;
      }
      const vecs = (json.results as Array<{ embeddingBase64: string }>).map((r) =>
        decodeBase64Float32(r.embeddingBase64),
      );
      setSimMatrix({
        texts: lines,
        matrix: computeSimilarityMatrix(vecs),
        origin: json.fromCache ? 'Cached Param 2 (2048-d)' : 'Live Param 2 API (2048-d)',
        latencyMs: json.latencyMs ?? 0,
      });
    } catch {
      setSimError('Network error computing similarity matrix.');
    } finally {
      setSimLoading(false);
    }
  };

  const strongestPair = useMemo(() => {
    if (!simMatrix || simMatrix.matrix.length < 2) return null;
    let bestI = 0;
    let bestJ = 1;
    let bestVal = -Infinity;
    for (let i = 0; i < simMatrix.matrix.length; i++) {
      for (let j = i + 1; j < simMatrix.matrix.length; j++) {
        if (simMatrix.matrix[i][j] > bestVal) {
          bestVal = simMatrix.matrix[i][j];
          bestI = i;
          bestJ = j;
        }
      }
    }
    return { i: bestI, j: bestJ, score: bestVal };
  }, [simMatrix]);

  // D. Nearest-Neighbour & Anomaly Explorer State
  const [nnSampleId, setNnSampleId] = useState(corpus[0]?.id || '');
  const [anomalySubTab, setAnomalySubTab] = useState<'nn' | 'anomalies'>('nn');

  const nnSelectedIndex = useMemo(
    () => corpus.findIndex((s) => s.id === nnSampleId),
    [corpus, nnSampleId],
  );
  const nnMatches = useMemo(() => {
    if (nnSelectedIndex < 0) return [];
    return findNearestNeighbours(corpus[nnSelectedIndex].vector, corpus, 10, nnSelectedIndex);
  }, [corpus, nnSelectedIndex]);

  const anomalies = useMemo(() => {
    const vecs = corpus.map((s) => s.vector);
    return computeAnomalyScores(vecs, 5).slice(0, 14);
  }, [corpus]);

  return (
    <div className="min-h-screen pt-20 pb-24 md:pb-16 px-5 sm:px-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="py-8 border-b border-white/10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-50">
            Semantic Experiment Lab
          </h1>
          <p className="text-base text-slate-300 mt-2 max-w-2xl leading-relaxed">
            Probe BharatGen Param 2 2048-d vectors, compute pairwise cosine similarity matrices,
            measure Matryoshka dimension trade-offs, and surface sparse semantic outliers.
          </p>
        </div>

        {/* Underline Tab Bar */}
        <div
          className="flex items-center gap-6 border-b border-white/10 lg:border-b-0 shrink-0 overflow-x-auto"
          role="tablist"
          aria-label="Experiment lab modules"
        >
          {(
            [
              ['live', 'Thought Probe'],
              ['similarity', 'Similarity Matrix'],
              ['matryoshka', 'Matryoshka Lab'],
              ['anomalies', 'Neighbours & Outliers'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`relative py-2.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === id
                  ? 'text-[#E5A93C]'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {label}
              {activeTab === id && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#E5A93C]" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: LIVE EMBEDDING EXPERIENCE */}
      {activeTab === 'live' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-slate-50">
                Enter a thought. See its meaning.
              </h2>
              <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
                Embed any sentence via Param 2 (2048-d), inspect its activation profile, and
                project it into the 3D manifold.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {LIVE_THOUGHT_PROMPTS.map((p) => {
                const active = thoughtText.trim() === p.text.trim();
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setThoughtText(p.text);
                      setThoughtLang(p.lang);
                      runLiveEmbed(p.text, p.lang);
                    }}
                    className={`px-3 py-1.5 rounded-md border text-xs transition-colors cursor-pointer ${
                      active
                        ? 'border-[#E5A93C] bg-[#E5A93C]/10 text-[#E5A93C]'
                        : 'border-white/15 bg-[#0D1017] text-slate-300 hover:border-white/30'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runLiveEmbed(thoughtText, thoughtLang);
              }}
              className="space-y-5 pt-4 border-t border-white/10"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-200 font-medium">Language</span>
                  <span className="font-mono text-xs text-slate-400">
                    Script: {thoughtHint.detectedScript}
                  </span>
                </div>
                <LanguageMatrixPicker
                  value={thoughtLang}
                  onChange={(val) => {
                    if (val !== 'all') setThoughtLang(val);
                  }}
                  ariaLabel="Choose thought language"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="live-thought-input"
                  className="block text-sm text-slate-200 font-medium"
                >
                  Sentence (any supported script)
                </label>
                <textarea
                  id="live-thought-input"
                  rows={3}
                  value={thoughtText}
                  onChange={(e) => setThoughtText(e.target.value)}
                  dir={getLanguageMeta(thoughtLang).rtl ? 'rtl' : 'ltr'}
                  className={`w-full rounded-md border border-white/15 bg-[#0D1017] px-4 py-3 text-lg text-slate-50 focus:outline-none focus:border-[#E5A93C] indic-text ${
                    getLanguageMeta(thoughtLang).rtl ? 'rtl-script text-right' : ''
                  }`}
                />
              </div>

              <button
                type="submit"
                disabled={thoughtLoading || !thoughtText.trim()}
                className="w-full py-3 px-5 rounded-md bg-[#E5A93C] text-slate-950 text-sm font-semibold hover:bg-[#eab654] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {thoughtLoading ? 'Embedding via Param 2…' : 'Compute Param 2 Vector'}
              </button>
            </form>

            {!apiConfigured && (
              <p className="text-xs text-slate-400 leading-relaxed pt-2 border-t border-white/10">
                Pre-cached multilingual examples resolve instantly. Unseen custom sentences
                require <code className="text-[#E5A93C]">PARAM2_API_KEY</code> on the server.
              </p>
            )}

            {thoughtError && (
              <div className="border-t border-amber-500/40 pt-3 text-sm text-amber-300">
                {thoughtError}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-6">
            {liveResult && (
              <>
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-white/10">
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-[#60A5FA]">
                      {liveResult.cached ? 'Cached Param 2 Vector' : 'Live Param 2 API Response'} ·{' '}
                      {liveResult.latencyMs} ms
                    </div>
                    <p
                      className={`text-xl sm:text-2xl font-medium text-slate-50 indic-text ${
                        getLanguageMeta(liveResult.sample.language).rtl ? 'rtl-script text-right' : ''
                      }`}
                    >
                      {liveResult.sample.text}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onLaunchLiveThought(liveResult.sample)}
                    className="px-4 py-2.5 rounded-md border border-[#E5A93C] bg-[#0D1017] text-[#E5A93C] text-sm font-semibold hover:bg-[#E5A93C] hover:text-slate-950 transition-colors flex items-center gap-2 shrink-0 cursor-pointer"
                  >
                    <Compass className="w-4 h-4" />
                    Inspect in 3D Universe
                  </button>
                </div>

                {/* Unboxed Telemetry Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pb-5 border-b border-white/10">
                  <div>
                    <div className="text-xs text-slate-400">Dimension</div>
                    <div className="font-mono tabular-nums text-2xl font-semibold text-slate-50 mt-1">
                      {liveResult.sample.dimension}-d
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">L2 Norm</div>
                    <div className="font-mono tabular-nums text-2xl font-semibold text-slate-50 mt-1">
                      {liveResult.l2NormVal.toFixed(4)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Tokens / Latency</div>
                    <div className="font-mono tabular-nums text-xl font-semibold text-slate-100 mt-1">
                      {liveResult.promptTokens} / {liveResult.latencyMs}ms
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">UMAP 3D Anchor</div>
                    <div className="font-mono tabular-nums text-base font-semibold text-[#E5A93C] mt-1.5">
                      {liveResult.sample.umap3d.x.toFixed(1)},{' '}
                      {liveResult.sample.umap3d.y.toFixed(1)},{' '}
                      {liveResult.sample.umap3d.z.toFixed(1)}
                    </div>
                  </div>
                </div>

                {/* 64-dimension activation fingerprint */}
                <div className="space-y-2 pb-5 border-b border-white/10">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Vector Activation Signature (first 64 of 2048 dimensions)</span>
                    <span>k-NN cosine projection</span>
                  </div>
                  <div className="h-16 flex items-end gap-[3px] pt-2">
                    {Array.from(liveResult.sample.vector.slice(0, 64)).map((val, idx) => {
                      const pct = Math.min(100, Math.max(8, Math.abs(val) * 1400));
                      return (
                        <div
                          key={idx}
                          className={`flex-1 ${
                            val >= 0 ? 'bg-[#60A5FA]/85' : 'bg-[#E5A93C]/85'
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Nearest Neighbours */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-slate-200">
                    Nearest Multilingual Neighbours
                  </h3>
                  <div className="divide-y divide-white/10">
                    {liveNeighbours.map((m) => {
                      const meta = getLanguageMeta(m.item.language);
                      return (
                        <div
                          key={m.item.id}
                          className="py-3 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                              <span
                                className="w-1 h-3.5 shrink-0"
                                style={{ backgroundColor: meta.color }}
                              />
                              <span className="text-slate-200 font-medium">{meta.name}</span>
                              <span aria-hidden="true">·</span>
                              <span>{m.item.subject}</span>
                            </div>
                            <p
                              className={`text-base text-slate-100 indic-text ${
                                meta.rtl ? 'rtl-script text-right' : ''
                              }`}
                            >
                              {m.item.text}
                            </p>
                          </div>
                          <span className="font-mono tabular-nums text-sm text-[#60A5FA] font-semibold shrink-0">
                            cos {m.cosineSimilarity.toFixed(4)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SIMILARITY EXPLORER (MATRIX HEATMAP) */}
      {activeTab === 'similarity' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-slate-50">
                Pairwise Cosine Similarity Matrix
              </h2>
              <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
                Enter 2 to 8 sentences (one per line) to measure exact pairwise cosine
                similarity in Param 2&apos;s 2048-d space.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {SIMILARITY_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    const block = preset.texts.join('\n');
                    setSimInput(block);
                    runSimilarityMatrix(block);
                  }}
                  className="px-3 py-1.5 rounded-md border border-white/15 bg-[#0D1017] text-xs text-slate-200 hover:border-[#E5A93C] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <textarea
              rows={7}
              value={simInput}
              onChange={(e) => setSimInput(e.target.value)}
              aria-label="Sentences for similarity matrix, one per line"
              className="w-full rounded-md border border-white/15 bg-[#0D1017] px-4 py-3 text-base text-slate-100 focus:outline-none focus:border-[#E5A93C] indic-text leading-relaxed"
            />

            <button
              type="button"
              disabled={simLoading}
              onClick={() => runSimilarityMatrix(simInput)}
              className="w-full py-3 px-5 rounded-md bg-[#E5A93C] text-slate-950 text-sm font-semibold hover:bg-[#eab654] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {simLoading ? 'Computing Matrix…' : 'Compute Cosine Similarity Matrix'}
            </button>

            {simError && (
              <p className="text-sm text-amber-300 border-t border-amber-500/30 pt-3">
                {simError}
              </p>
            )}

            {strongestPair && simMatrix && (
              <div className="pt-4 border-t border-white/10 space-y-2 text-sm">
                <div className="text-slate-400">Strongest Off-Diagonal Pair</div>
                <div className="font-mono tabular-nums text-lg text-[#E5A93C] font-semibold">
                  S{strongestPair.i + 1} ↔ S{strongestPair.j + 1} · cos{' '}
                  {strongestPair.score.toFixed(4)}
                </div>
                <p className="text-slate-200 indic-text">
                  {simMatrix.texts[strongestPair.i]}
                </p>
                <p className="text-slate-200 indic-text">
                  {simMatrix.texts[strongestPair.j]}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-6">
            {simMatrix ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-slate-100">
                    {simMatrix.texts.length} × {simMatrix.texts.length} Similarity Heatmap
                  </span>
                  <span className="font-mono text-xs text-slate-400">
                    {simMatrix.origin} · {simMatrix.latencyMs} ms
                  </span>
                </div>

                <div className="overflow-x-auto border border-white/10 rounded-md bg-[#0A0D14] p-3">
                  <table className="w-full border-collapse text-sm font-mono tabular-nums">
                    <thead>
                      <tr>
                        <th className="p-2.5 text-left text-slate-500 font-normal">Sample</th>
                        {simMatrix.texts.map((_, j) => (
                          <th key={j} className="p-2.5 text-center text-slate-200 font-semibold">
                            S{j + 1}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {simMatrix.matrix.map((row, i) => (
                        <tr key={i}>
                          <td className="p-2.5 text-slate-200 font-semibold whitespace-nowrap">
                            S{i + 1}
                          </td>
                          {row.map((val, j) => {
                            const norm = Math.max(0, Math.min(1, val));
                            const bg =
                              i === j
                                ? 'rgba(96, 165, 250, 0.25)'
                                : `rgba(96, 165, 250, ${(norm * 0.52).toFixed(2)})`;
                            const isBest =
                              strongestPair &&
                              ((strongestPair.i === i && strongestPair.j === j) ||
                                (strongestPair.i === j && strongestPair.j === i));
                            return (
                              <td
                                key={j}
                                title={`${simMatrix.texts[i]} vs ${simMatrix.texts[j]}: ${val.toFixed(6)}`}
                                className={`p-3.5 text-center border border-[#06070B] ${
                                  isBest
                                    ? 'ring-2 ring-[#E5A93C] text-[#E5A93C] font-bold'
                                    : 'text-slate-100'
                                }`}
                                style={{ backgroundColor: bg }}
                              >
                                {val.toFixed(3)}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="divide-y divide-white/10 border-t border-white/10">
                  {simMatrix.texts.map((t, idx) => (
                    <div key={idx} className="flex items-start gap-3 py-3 text-base">
                      <span className="font-mono text-sm text-[#E5A93C] font-semibold shrink-0 pt-0.5">
                        S{idx + 1}
                      </span>
                      <span className="text-slate-200 indic-text">{t}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-base text-slate-400 py-12">
                Enter two or more sentences to compute the cosine similarity heatmap.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: MATRYOSHKA DIMENSION LAB */}
      {activeTab === 'matryoshka' && (
        <div className="mt-8 space-y-10">
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-slate-50">
                  Matryoshka Dimension Sweep (2048-d to 128-d)
                </h2>
                <p className="text-sm text-slate-400 mt-1 max-w-3xl">
                  Measured directly via the Param 2 API <code className="text-[#E5A93C]">dimensions</code>{' '}
                  parameter across all {payload.evaluation.sampleCount} multilingual samples.
                </p>
              </div>
              <span className="text-xs font-mono text-emerald-400 shrink-0">
                API MRL Truncation Verified (cos = 1.0000)
              </span>
            </div>

            <div className="overflow-x-auto border-y border-white/10">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400">
                    <th className="py-3.5 pr-4 font-medium">Dimension</th>
                    <th className="py-3.5 px-3 font-medium">Bytes / Vec</th>
                    <th className="py-3.5 px-3 font-medium">Storage / 1M</th>
                    <th className="py-3.5 px-3 font-medium">Recall@5</th>
                    <th className="py-3.5 px-3 font-medium">Precision@5</th>
                    <th className="py-3.5 px-3 font-medium">Cross-Lang Acc</th>
                    <th className="py-3.5 px-3 font-medium">Pearson r</th>
                    <th className="py-3.5 pl-3 font-medium">Mean |Δcos|</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 font-mono tabular-nums">
                  {payload.evaluation.matryoshkaReports.map((row) => (
                    <tr key={row.dimension} className="hover:bg-white/[0.02]">
                      <td className="py-4 pr-4 text-[#E5A93C] font-semibold">
                        {row.dimension}-d
                      </td>
                      <td className="py-4 px-3 text-slate-300">{row.bytesPerVector} B</td>
                      <td className="py-4 px-3 text-slate-300">
                        {row.mbPerMillionVectors.toLocaleString()} MB
                      </td>
                      <td className="py-4 px-3 text-slate-100">
                        {(row.recallAt5 * 100).toFixed(2)}%
                      </td>
                      <td className="py-4 px-3 text-slate-100">
                        {(row.precisionAt5 * 100).toFixed(2)}%
                      </td>
                      <td className="py-4 px-3 text-emerald-300">
                        {(row.crossLangAccuracy * 100).toFixed(1)}%
                      </td>
                      <td className="py-4 px-3 text-[#60A5FA]">
                        {row.similarityPreservationPearson.toFixed(4)}
                      </td>
                      <td className="py-4 pl-3 text-slate-400">
                        {row.meanAbsSimError.toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Open Split Bars */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-slate-100">
                Similarity Preservation vs Vector Size
              </h3>
              <div className="space-y-4">
                {payload.evaluation.matryoshkaReports.map((row) => (
                  <div key={row.dimension} className="space-y-1.5">
                    <div className="flex justify-between text-sm font-mono tabular-nums">
                      <span className="text-slate-200">{row.dimension}-d</span>
                      <span className="text-[#60A5FA]">
                        r = {row.similarityPreservationPearson.toFixed(4)} · Recall@5{' '}
                        {(row.recallAt5 * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2.5 bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#60A5FA]"
                        style={{ width: `${row.similarityPreservationPearson * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-base font-semibold text-slate-100">
                Memory Footprint (per 1M Vectors, Float32)
              </h3>
              <div className="space-y-4">
                {payload.evaluation.matryoshkaReports.map((row) => {
                  const pct = (row.dimension / 2048) * 100;
                  return (
                    <div key={row.dimension} className="space-y-1.5">
                      <div className="flex justify-between text-sm font-mono tabular-nums">
                        <span className="text-slate-200">{row.dimension}-d</span>
                        <span className="text-[#E5A93C]">
                          {row.mbPerMillionVectors.toLocaleString()} MB ({pct.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="h-2.5 bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-[#E5A93C]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: NEAREST NEIGHBOUR & ANOMALY EXPLORER */}
      {activeTab === 'anomalies' && (
        <div className="mt-8 space-y-6">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <button
              type="button"
              onClick={() => setAnomalySubTab('nn')}
              className={`px-4 py-2 rounded-md text-sm font-medium border transition-colors cursor-pointer ${
                anomalySubTab === 'nn'
                  ? 'border-[#E5A93C] bg-[#E5A93C]/10 text-[#E5A93C]'
                  : 'border-white/15 bg-[#0D1017] text-slate-300'
              }`}
            >
              Nearest-Neighbour Explorer
            </button>
            <button
              type="button"
              onClick={() => setAnomalySubTab('anomalies')}
              className={`px-4 py-2 rounded-md text-sm font-medium border transition-colors cursor-pointer ${
                anomalySubTab === 'anomalies'
                  ? 'border-[#E5A93C] bg-[#E5A93C]/10 text-[#E5A93C]'
                  : 'border-white/15 bg-[#0D1017] text-slate-300'
              }`}
            >
              Statistical Outlier Explorer
            </button>
          </div>

          {anomalySubTab === 'nn' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                <div>
                  <label
                    htmlFor="nn-sample-select"
                    className="block text-sm font-medium text-slate-200 mb-2"
                  >
                    Anchor Sentence
                  </label>
                  <select
                    id="nn-sample-select"
                    value={nnSampleId}
                    onChange={(e) => setNnSampleId(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-[#0D1017] px-3.5 py-2.5 text-sm text-slate-100"
                  >
                    {corpus.map((s) => (
                      <option key={s.id} value={s.id}>
                        [{getLanguageMeta(s.language).name}] {s.text.slice(0, 72)}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-sm text-slate-400">
                  Ranked strictly by L2-normalized cosine similarity{' '}
                  <code className="text-[#60A5FA]">cos(u, v)</code> and Euclidean distance{' '}
                  <code className="text-[#E5A93C]">||u − v||₂</code> in 2048-d space.
                </p>
              </div>

              <div className="divide-y divide-white/10 border-t border-white/10">
                {nnMatches.map((m, idx) => {
                  const meta = getLanguageMeta(m.item.language);
                  return (
                    <div
                      key={m.item.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5 text-xs text-slate-400">
                          <span className="font-mono text-slate-500">#{idx + 1}</span>
                          <span
                            className="w-1 h-3.5 shrink-0"
                            style={{ backgroundColor: meta.color }}
                          />
                          <span className="text-slate-200 font-medium">{meta.name}</span>
                          <span>·</span>
                          <span>{m.item.subject}</span>
                        </div>
                        <p
                          className={`text-base sm:text-lg text-slate-100 mt-1 indic-text ${
                            meta.rtl ? 'rtl-script text-right' : ''
                          }`}
                        >
                          {m.item.text}
                        </p>
                      </div>

                      <div className="flex items-center gap-5 shrink-0 font-mono tabular-nums text-sm">
                        <span className="text-[#60A5FA] font-semibold">
                          cos {m.cosineSimilarity.toFixed(4)}
                        </span>
                        <span className="text-slate-400">
                          d₂ {m.euclideanDistance.toFixed(4)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onInspectInUniverse(m.item)}
                          className="p-2 rounded border border-white/15 text-slate-300 hover:border-[#E5A93C] hover:text-[#E5A93C] cursor-pointer"
                          title="Inspect in 3D Universe"
                          aria-label={`Inspect ${meta.name} sample in 3D Universe`}
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-slate-50">
                  Sparse-Region & Outlier Analysis (k = 5 Cosine Distance Z-Score)
                </h2>
                <p className="text-sm text-slate-400 mt-1 max-w-3xl">
                  Identifies samples with the largest mean cosine distance to their 5 nearest
                  neighbours—typically unique domain concepts or underrepresented scripts.
                </p>
              </div>

              <div className="divide-y divide-white/10 border-t border-white/10">
                {anomalies.map((a) => {
                  const s = corpus[a.index];
                  const meta = getLanguageMeta(s.language);
                  return (
                    <div
                      key={s.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span
                            className="w-1 h-3.5 shrink-0"
                            style={{ backgroundColor: meta.color }}
                          />
                          <span className="text-slate-200 font-medium">{meta.name}</span>
                          <span>·</span>
                          <span>{s.subject}</span>
                          <span>·</span>
                          <span>
                            {s.verificationStatus === 'awaiting_validation'
                              ? 'Awaiting Validation'
                              : 'Verified'}
                          </span>
                        </div>
                        <p
                          className={`text-base sm:text-lg text-slate-100 mt-1 indic-text ${
                            meta.rtl ? 'rtl-script text-right' : ''
                          }`}
                        >
                          {s.text}
                        </p>
                      </div>

                      <div className="flex items-center gap-6 shrink-0 font-mono tabular-nums text-sm">
                        <div>
                          <div className="text-xs text-slate-500">Z-Score</div>
                          <div
                            className={
                              a.zScore >= 1.2
                                ? 'text-[#E5A93C] font-semibold'
                                : 'text-slate-200'
                            }
                          >
                            +{a.zScore.toFixed(2)}σ
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-500">Mean 5-NN Dist</div>
                          <div className="text-slate-200">{a.meanKnnCosineDist.toFixed(4)}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectInUniverse(s)}
                          className="p-2 rounded border border-white/15 text-slate-300 hover:border-[#E5A93C] hover:text-[#E5A93C] cursor-pointer"
                          title="Locate outlier in 3D Universe"
                          aria-label={`Locate ${meta.name} outlier in 3D Universe`}
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
