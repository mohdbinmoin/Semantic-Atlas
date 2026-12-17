import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Compass, Info } from 'lucide-react';
import type { HydratedCorpusSample, ScheduledLanguageId } from '../types/atlas';
import {
  SCHEDULED_LANGUAGES,
  detectScriptLanguageHint,
  getLanguageMeta,
} from '../lib/languages';
import { decodeBase64Float32, findNearestNeighbours } from '../lib/math';
import { LanguageMatrixPicker, PrecisionStepper } from './ObservatoryControls';

interface CrossLanguagePortalProps {
  corpus: HydratedCorpusSample[];
  initialSentence?: string;
  initialLanguage?: ScheduledLanguageId;
  apiConfigured: boolean;
  onShowBridgeInUniverse: (sourceId: string | null, targetIds: string[]) => void;
}

const PRESET_QUERIES: Array<{
  label: string;
  language: ScheduledLanguageId;
  text: string;
}> = [
  {
    label: 'Malayalam · Education',
    language: 'ml',
    text: 'വിദ്യാഭ്യാസം എല്ലാവർക്കും ലഭ്യമാകണം',
  },
  {
    label: 'Hindi · Solar Physics',
    language: 'hi',
    text: 'सौर पैनल फोटोवोल्टिक कोशिकाओं के माध्यम से सूर्य के प्रकाश को सीधे स्वच्छ विद्युत ऊर्जा में बदलते हैं।',
  },
  {
    label: 'Tamil · Human Dignity',
    language: 'ta',
    text: 'மனிதப் பிறவியினர் சகலரும் சுதந்திரமாகவே பிறக்கின்றனர்; அவர்கள் மதிப்பிலும் உரிமைகளிலும் சமமானவர்கள்.',
  },
  {
    label: 'Urdu · History (RTL)',
    language: 'ur',
    text: 'نالندہ اور تکشلا جیسی قدیم یونیورسٹیوں نے فلکیات، طب اور فلسفہ کے عالموں کو اپنی طرف متوجہ کیا۔',
  },
  {
    label: 'Santali · Agriculture',
    language: 'sat',
    text: 'ᱦᱳᱲᱳ ᱟᱨ ᱪᱟᱥ ᱵᱟᱥ ᱞᱟᱹᱜᱤᱫ ᱥᱚᱢᱚᱭ ᱨᱮ ᱫᱟᱜ ᱡᱟᱹᱲᱤ ᱟᱨ ᱦᱟᱥᱟ ᱨᱮᱭᱟᱜ ᱚᱫᱟ ᱟᱹᱰᱤ ᱞᱟᱹᱠᱛᱤ ᱠᱟᱱᱟ ᱾',
  },
];

export function CrossLanguagePortal({
  corpus,
  initialSentence,
  initialLanguage,
  apiConfigured,
  onShowBridgeInUniverse,
}: CrossLanguagePortalProps) {
  const [inputText, setInputText] = useState(
    initialSentence || 'വിദ്യാഭ്യാസം എല്ലാവർക്കും ലഭ്യമാകണം',
  );
  const [sourceLang, setSourceLang] = useState<ScheduledLanguageId>(
    initialLanguage || 'ml',
  );
  const [targetScope, setTargetScope] = useState<'all' | 'selected'>('all');
  const [selectedTargets, setSelectedTargets] = useState<ScheduledLanguageId[]>([
    'hi',
    'ta',
    'bn',
    'mr',
    'te',
    'ur',
    'en',
  ]);
  const [threshold, setThreshold] = useState(0.55);
  const [topK, setTopK] = useState(8);

  const [queryVector, setQueryVector] = useState<Float32Array | null>(null);
  const [matchedCorpusId, setMatchedCorpusId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [originLabel, setOriginLabel] = useState<'cached_param2' | 'live_param2_api'>(
    'cached_param2',
  );
  const [latencyMs, setLatencyMs] = useState<number>(0);

  useEffect(() => {
    if (initialSentence) setInputText(initialSentence);
    if (initialLanguage) setSourceLang(initialLanguage);
  }, [initialSentence, initialLanguage]);

  const scriptHint = useMemo(() => detectScriptLanguageHint(inputText), [inputText]);

  const runBridgeQuery = async (textToQuery: string) => {
    const trimmed = textToQuery.trim();
    if (!trimmed) return;
    setErrorMsg(null);

    const exactMatch = corpus.find((s) => s.text.trim() === trimmed);
    if (exactMatch) {
      setQueryVector(exactMatch.vector);
      setMatchedCorpusId(exactMatch.id);
      setOriginLabel('cached_param2');
      setLatencyMs(1);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/embed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: [trimmed], dimensions: 2048 }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Failed to compute Param 2 embedding.');
        setLoading(false);
        return;
      }
      const item = json.results[0];
      setQueryVector(decodeBase64Float32(item.embeddingBase64));
      setMatchedCorpusId(null);
      setOriginLabel(item.cached ? 'cached_param2' : 'live_param2_api');
      setLatencyMs(json.latencyMs || 0);
    } catch {
      setErrorMsg('Network error reaching the Param 2 embedding endpoint.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runBridgeQuery(inputText);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [corpus]);

  const bridgeMatches = useMemo(() => {
    if (!queryVector) return [];
    const excludeIdx = matchedCorpusId
      ? corpus.findIndex((s) => s.id === matchedCorpusId)
      : -1;
    const all = findNearestNeighbours(queryVector, corpus, corpus.length, excludeIdx);
    const filtered = all.filter((m) => {
      if (m.item.language === sourceLang) return false;
      if (m.cosineSimilarity < threshold) return false;
      if (targetScope === 'selected' && !selectedTargets.includes(m.item.language)) {
        return false;
      }
      return true;
    });
    const seenLang = new Set<string>();
    const diverse: typeof filtered = [];
    for (const m of filtered) {
      if (!seenLang.has(m.item.language)) {
        seenLang.add(m.item.language);
        diverse.push(m);
      }
      if (diverse.length >= topK) break;
    }
    return diverse;
  }, [queryVector, matchedCorpusId, corpus, sourceLang, threshold, targetScope, selectedTargets, topK]);

  const toggleTargetLang = (id: ScheduledLanguageId) => {
    setSelectedTargets((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const sourceMeta = getLanguageMeta(sourceLang);

  return (
    <div className="min-h-screen pt-20 pb-24 md:pb-16 px-5 sm:px-8 max-w-7xl mx-auto">
      {/* Clean Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 py-8 border-b border-white/10">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-50">
            Language Bridge Observatory
          </h1>
          <p className="text-base text-slate-300 mt-2 max-w-2xl leading-relaxed">
            Measure cross-script semantic alignment from any Indian language across all 22
            scheduled languages inside Param 2&apos;s shared 2048-dimensional space.
          </p>
        </div>

        {matchedCorpusId && bridgeMatches.length > 0 && (
          <button
            type="button"
            onClick={() =>
              onShowBridgeInUniverse(
                matchedCorpusId,
                bridgeMatches.map((m) => m.item.id),
              )
            }
            className="px-5 py-2.5 rounded-md border border-[#E5A93C]/60 bg-[#0D1017] text-[#E5A93C] text-sm font-semibold hover:bg-[#E5A93C] hover:text-slate-950 transition-colors flex items-center gap-2 self-start md:self-auto shrink-0 cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            View Connections in 3D Universe
          </button>
        )}
      </div>

      {/* Main Open Architectural Grid (No nested cards-in-cards) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mt-8">
        {/* Left Instrument Column */}
        <div className="lg:col-span-5 space-y-8">
          {/* Verified Parallel Presets */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-200">
              Parallel Corpus Presets
            </h2>
            <div className="flex flex-wrap gap-2">
              {PRESET_QUERIES.map((preset) => {
                const active = inputText.trim() === preset.text.trim();
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setInputText(preset.text);
                      setSourceLang(preset.language);
                      runBridgeQuery(preset.text);
                    }}
                    className={`px-3.5 py-2 rounded-md text-sm border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#E5A93C] bg-[#E5A93C]/10 text-[#E5A93C] font-medium'
                        : 'border-white/15 bg-[#0D1017] text-slate-300 hover:border-white/30'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Query Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runBridgeQuery(inputText);
            }}
            className="pt-6 border-t border-white/10 space-y-6"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-200">
                  Source Language
                </span>
                <span className="text-xs font-mono text-slate-400">
                  Script: {scriptHint.detectedScript}
                </span>
              </div>

              <LanguageMatrixPicker
                value={sourceLang}
                onChange={(val) => {
                  if (val !== 'all') setSourceLang(val);
                }}
                ariaLabel="Choose source language"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="bridge-text-input"
                className="block text-sm font-semibold text-slate-200"
              >
                Source Sentence
              </label>
              <textarea
                id="bridge-text-input"
                rows={3}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                dir={sourceMeta.rtl ? 'rtl' : 'ltr'}
                placeholder="Enter a sentence in any Indian language…"
                className={`w-full rounded-md border border-white/15 bg-[#0D1017] px-4 py-3 text-lg text-slate-50 focus:outline-none focus:border-[#E5A93C] indic-text ${
                  sourceMeta.rtl ? 'rtl-script text-right' : ''
                }`}
              />
            </div>

            {/* Calibrated Precision Steppers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-1">
              <PrecisionStepper
                label="Cosine Threshold"
                value={threshold}
                min={0.3}
                max={0.95}
                step={0.05}
                formatValue={(v) => v.toFixed(2)}
                onChange={setThreshold}
                ariaLabel="Cosine similarity threshold"
              />
              <PrecisionStepper
                label="Top-K Languages"
                value={topK}
                min={3}
                max={18}
                step={1}
                onChange={setTopK}
                ariaLabel="Top K language matches"
              />
            </div>

            {/* Target Scope */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-300 font-medium">Target Scope</span>
                <div className="flex rounded-md border border-white/15 bg-[#0D1017] p-0.5">
                  <button
                    type="button"
                    onClick={() => setTargetScope('all')}
                    className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer ${
                      targetScope === 'all'
                        ? 'bg-[#E5A93C] text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    One-to-All (22)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetScope('selected')}
                    className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer ${
                      targetScope === 'selected'
                        ? 'bg-[#E5A93C] text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Selected ({selectedTargets.length})
                  </button>
                </div>
              </div>

              {targetScope === 'selected' && (
                <div className="grid grid-cols-3 gap-1.5 max-h-40 overflow-y-auto pt-1">
                  {SCHEDULED_LANGUAGES.filter((l) => l.id !== sourceLang).map((l) => {
                    const active = selectedTargets.includes(l.id);
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => toggleTargetLang(l.id)}
                        className={`px-2.5 py-1.5 rounded border text-xs text-left truncate transition-colors cursor-pointer ${
                          active
                            ? 'border-[#E5A93C]/70 bg-[#E5A93C]/10 text-[#E5A93C]'
                            : 'border-white/10 bg-[#0D1017] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {l.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="w-full py-3 px-5 rounded-md bg-[#E5A93C] text-slate-950 text-sm font-semibold hover:bg-[#eab654] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? 'Computing Param 2 Embedding…' : 'Compute Cross-Language Alignment'}
            </button>

            {errorMsg && (
              <p className="text-sm text-amber-300 border-t border-amber-500/30 pt-3">
                {errorMsg}
              </p>
            )}

            {!apiConfigured && (
              <p className="text-xs text-slate-400 leading-relaxed">
                Presets resolve from precomputed Param 2 embeddings. Custom unseen text uses{' '}
                <code className="text-[#E5A93C]">PARAM2_API_KEY</code> on the server.
              </p>
            )}
          </form>

          {/* Scientific Note */}
          <div className="pt-5 border-t border-white/10 flex gap-3 text-sm text-slate-300">
            <Info className="w-4 h-4 text-[#60A5FA] shrink-0 mt-1" />
            <p className="leading-relaxed">
              <strong className="text-slate-100">Semantic alignment, not translation:</strong>{' '}
              High cosine similarity shows that Param 2 places these texts in the same
              region of meaning space, not word-for-word translation equivalence.
            </p>
          </div>
        </div>

        {/* Right Visualization & Side-by-Side Comparison Column */}
        <div className="lg:col-span-7 space-y-8">
          {/* Large Multilingual Alignment Arc SVG */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-slate-100">
                Multilingual Alignment Arcs ({bridgeMatches.length} matches)
              </span>
              <span className="font-mono tabular-nums text-xs text-slate-400">
                {originLabel === 'live_param2_api' ? 'Live Param 2 API' : 'Cached Param 2'} ·{' '}
                {latencyMs} ms · 2048-d
              </span>
            </div>

            <div className="w-full overflow-hidden rounded-md bg-[#0A0D14] border border-white/10">
              <svg
                viewBox="0 0 760 360"
                className="w-full h-auto"
                role="img"
                aria-label="Animated language bridge visualization"
              >
                <defs>
                  <radialGradient id="bridgeGlow" cx="22%" cy="50%" r="48%">
                    <stop offset="0%" stopColor="rgba(229,169,60,0.14)" />
                    <stop offset="100%" stopColor="rgba(6,7,11,0)" />
                  </radialGradient>
                </defs>
                <rect width="760" height="360" fill="url(#bridgeGlow)" />

                {/* Source Node */}
                <g>
                  <circle
                    cx="145"
                    cy="180"
                    r="56"
                    fill="#06070B"
                    stroke={sourceMeta.color}
                    strokeWidth="2.5"
                  />
                  <text
                    x="145"
                    y="173"
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="16"
                    fontWeight="600"
                  >
                    {sourceMeta.name}
                  </text>
                  <text
                    x="145"
                    y="196"
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="14"
                  >
                    {sourceMeta.nativeName}
                  </text>
                </g>

                {/* Target Arcs & Native Script Labels */}
                {bridgeMatches.map((match, idx) => {
                  const total = Math.max(1, bridgeMatches.length);
                  const y = 32 + ((idx + 0.5) / total) * 296;
                  const targetX = 560;
                  const targetMeta = getLanguageMeta(match.item.language);
                  const sim = match.cosineSimilarity;
                  const strokeW = 1.4 + Math.max(0, sim - 0.5) * 6;
                  const midX = 352;
                  const ctrlY = (180 + y) / 2 + (idx % 2 === 0 ? -18 : 18);

                  return (
                    <g key={match.item.id}>
                      <path
                        d={`M 201 180 Q ${midX} ${ctrlY} ${targetX - 12} ${y}`}
                        fill="none"
                        stroke={targetMeta.color}
                        strokeOpacity={0.45 + sim * 0.5}
                        strokeWidth={strokeW}
                      />
                      <text
                        x={targetX - 24}
                        y={y + 4}
                        textAnchor="end"
                        fill="#CBD5E1"
                        fontSize="12"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {sim.toFixed(3)}
                      </text>
                      <circle cx={targetX} cy={y} r="7" fill={targetMeta.color} />
                      <text
                        x={targetX + 16}
                        y={y + 5}
                        fill="#F1F5F9"
                        fontSize="13.5"
                        fontWeight="500"
                      >
                        {targetMeta.name} ({targetMeta.nativeName})
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Open Architectural Comparison Rows (Zero nested boxes!) */}
          <div className="divide-y divide-white/10 border-t border-white/10">
            {bridgeMatches.length === 0 ? (
              <div className="py-10 text-center text-base text-slate-400">
                No cross-language matches met the cosine threshold ({threshold.toFixed(2)}).
                Lower the threshold stepper to expand alignment candidates.
              </div>
            ) : (
              bridgeMatches.map((match) => {
                const tMeta = getLanguageMeta(match.item.language);
                const proximityPct = Math.round(Math.max(0, match.cosineSimilarity) * 100);
                return (
                  <div key={match.item.id} className="py-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-1 h-4 shrink-0"
                          style={{ backgroundColor: tMeta.color }}
                        />
                        <span className="font-semibold text-slate-100">{tMeta.name}</span>
                        <span className="text-slate-400 indic-text">{tMeta.nativeName}</span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className="text-slate-400">{match.item.subject}</span>
                      </div>

                      <div className="flex items-center gap-4 font-mono tabular-nums text-sm">
                        <span className="text-slate-400">{proximityPct}% match</span>
                        <span className="text-[#60A5FA] font-semibold">
                          cos {match.cosineSimilarity.toFixed(4)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-1">
                      <div>
                        <div className="text-xs text-slate-500 mb-1">
                          Source ({sourceMeta.name})
                        </div>
                        <p
                          className={`text-base text-slate-300 indic-text ${
                            sourceMeta.rtl ? 'rtl-script text-right' : ''
                          }`}
                        >
                          {inputText}
                        </p>
                      </div>

                      <div>
                        <div className="text-xs text-slate-500 mb-1 flex items-center gap-1.5">
                          <ArrowRight className="w-3.5 h-3.5 text-[#E5A93C]" />
                          Aligned ({tMeta.name})
                        </div>
                        <p
                          className={`text-lg text-slate-50 indic-text ${
                            tMeta.rtl ? 'rtl-script text-right' : ''
                          }`}
                        >
                          {match.item.text}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
