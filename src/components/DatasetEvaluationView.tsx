import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Clock } from 'lucide-react';
import type {
  ApiStatusResponse,
  CorpusPayload,
  HydratedCorpusSample,
  ScheduledLanguageId,
  SubjectDomain,
} from '../types/atlas';
import { SCHEDULED_LANGUAGES, getLanguageMeta } from '../lib/languages';
import { LanguageMatrixPicker } from './ObservatoryControls';

interface DatasetEvaluationViewProps {
  corpus: HydratedCorpusSample[];
  payload: CorpusPayload;
  apiStatus: ApiStatusResponse | null;
  initialSubTab?: 'benchmarks' | 'architecture';
  onFilterLanguageInUniverse: (lang: ScheduledLanguageId) => void;
  onInspectSample: (sample: HydratedCorpusSample) => void;
}

export function DatasetEvaluationView({
  corpus,
  payload,
  apiStatus,
  initialSubTab = 'benchmarks',
  onFilterLanguageInUniverse,
  onInspectSample,
}: DatasetEvaluationViewProps) {
  const [subTab, setSubTab] = useState<'benchmarks' | 'architecture'>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);
  const [langFilter, setLangFilter] = useState<ScheduledLanguageId | 'all'>('all');
  const [subjectFilter, setSubjectFilter] = useState<SubjectDomain | 'all'>('all');

  const countsByLang = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of corpus) {
      map.set(s.language, (map.get(s.language) ?? 0) + 1);
    }
    return map;
  }, [corpus]);

  const filteredSamples = useMemo(() => {
    return corpus.filter((s) => {
      if (langFilter !== 'all' && s.language !== langFilter) return false;
      if (subjectFilter !== 'all' && s.subject !== subjectFilter) return false;
      return true;
    });
  }, [corpus, langFilter, subjectFilter]);

  const { param2Full, tfidfBaseline } = payload.evaluation;

  const benchmarkRows = [
    {
      metric: 'Recall@5',
      param2: `${(param2Full.recallAt5 * 100).toFixed(2)}%`,
      tfidf: `${(tfidfBaseline.recallAt5 * 100).toFixed(2)}%`,
      note: 'Share of same-concept cross-lingual targets retrieved in top 5',
    },
    {
      metric: 'Precision@5',
      param2: `${(param2Full.precisionAt5 * 100).toFixed(2)}%`,
      tfidf: `${(tfidfBaseline.precisionAt5 * 100).toFixed(2)}%`,
      note: 'Proportion of top-5 retrieved neighbours belonging to matching concept',
    },
    {
      metric: 'Cross-Language Accuracy',
      param2: `${(param2Full.crossLangAccuracy * 100).toFixed(2)}%`,
      tfidf: `${(tfidfBaseline.crossLangAccuracy * 100).toFixed(2)}%`,
      note: 'Top-1 cross-script concept retrieval accuracy across different languages',
    },
    {
      metric: 'Silhouette Score (K=10)',
      param2: param2Full.silhouetteScore.toFixed(4),
      tfidf: tfidfBaseline.silhouetteScore.toFixed(4),
      note: 'Cosine cluster separation vs cohesion (-1 to +1)',
    },
    {
      metric: 'Cluster Purity (K=10)',
      param2: `${(param2Full.clusterPurity * 100).toFixed(2)}%`,
      tfidf: `${(tfidfBaseline.clusterPurity * 100).toFixed(2)}%`,
      note: 'Alignment between unsupervised K-means clusters and concept groups',
    },
  ];

  return (
    <div className="min-h-screen pt-20 pb-24 md:pb-16 px-5 sm:px-8 max-w-7xl mx-auto space-y-12">
      {/* Header */}
      <div className="py-8 border-b border-white/10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-50">
            22-Language Coverage & Param 2 Model
          </h1>
          <p className="text-base text-slate-300 mt-2 max-w-3xl leading-relaxed">
            Explicit evaluation across all 22 Eighth Schedule Indian languages, measured against a
            conventional TF-IDF baseline, alongside dataset licensing and model methodology.
          </p>
        </div>

        <div className="flex items-center gap-6 border-b border-white/10 lg:border-b-0">
          <button
            type="button"
            onClick={() => setSubTab('benchmarks')}
            className={`relative py-2.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              subTab === 'benchmarks'
                ? 'text-[#E5A93C]'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Benchmarks & 22 Languages
            {subTab === 'benchmarks' && (
              <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#E5A93C]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('architecture')}
            className={`relative py-2.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              subTab === 'architecture'
                ? 'text-[#E5A93C]'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Param 2 Architecture
            {subTab === 'architecture' && (
              <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#E5A93C]" />
            )}
          </button>
        </div>
      </div>

      {subTab === 'benchmarks' ? (
        <>
          {/* Unboxed KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-white/10">
            <div>
              <div className="text-xs text-slate-400">Recall@5 (Param 2 2048-d)</div>
              <div className="font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-[#60A5FA] mt-1">
                {(param2Full.recallAt5 * 100).toFixed(2)}%
              </div>
              <div className="text-xs text-slate-500 mt-1">
                vs {(tfidfBaseline.recallAt5 * 100).toFixed(1)}% TF-IDF baseline
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Cross-Language Accuracy</div>
              <div className="font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-[#E5A93C] mt-1">
                {(param2Full.crossLangAccuracy * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Top-1 across distinct scripts
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Silhouette Score (K=10)</div>
              <div className="font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-slate-50 mt-1">
                {param2Full.silhouetteScore.toFixed(4)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                vs {tfidfBaseline.silhouetteScore.toFixed(4)} TF-IDF
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Evaluated Corpus</div>
              <div className="font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-slate-50 mt-1">
                {payload.evaluation.sampleCount}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                22 Scheduled Languages + English
              </div>
            </div>
          </div>

          {/* Benchmark Table & Dataset Provenance */}
          <section
            aria-labelledby="benchmark-heading"
            className="grid grid-cols-1 lg:grid-cols-12 gap-10"
          >
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="benchmark-heading" className="font-display text-2xl font-semibold text-slate-50">
                  Param 2 vs TF-IDF Baseline
                </h2>
                <span className="text-xs font-mono text-slate-400">
                  n = {payload.evaluation.sampleCount} · vocab{' '}
                  {tfidfBaseline.vocabularySize.toLocaleString()} n-grams
                </span>
              </div>

              <div className="overflow-x-auto border-y border-white/10">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400">
                      <th className="py-3 pr-4 font-medium">Metric</th>
                      <th className="py-3 px-3 font-medium text-[#60A5FA]">Param 2 (2048-d)</th>
                      <th className="py-3 px-3 font-medium text-[#E5A93C]">TF-IDF</th>
                      <th className="py-3 pl-3 font-medium hidden sm:table-cell">Definition</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {benchmarkRows.map((r) => (
                      <tr key={r.metric}>
                        <td className="py-3.5 pr-4 font-medium text-slate-100">{r.metric}</td>
                        <td className="py-3.5 px-3 font-mono tabular-nums text-[#60A5FA] font-semibold">
                          {r.param2}
                        </td>
                        <td className="py-3.5 px-3 font-mono tabular-nums text-[#E5A93C]">
                          {r.tfidf}
                        </td>
                        <td className="py-3.5 pl-3 text-slate-400 hidden sm:table-cell">{r.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-slate-50">
                Dataset Provenance & Licenses
              </h2>
              <div className="divide-y divide-white/10 border-y border-white/10">
                {payload.evaluation.datasetProvenance.map((prov) => (
                  <div key={prov.datasetId} className="py-3.5 text-sm space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-100">{prov.name}</span>
                      <span className="font-mono tabular-nums text-[#60A5FA]">
                        {prov.sampleCount} samples
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">
                      {prov.source} · v{prov.version} · {prov.license}
                    </div>
                    <p className="text-xs text-slate-500">{prov.notes}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 22 Scheduled Languages Coverage Directory */}
          <section aria-labelledby="coverage-heading" className="space-y-5 pt-4 border-t border-white/10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="coverage-heading" className="font-display text-2xl font-semibold text-slate-50">
                  India&apos;s 22 Scheduled Languages + English Reference
                </h2>
                <p className="text-sm text-slate-400 mt-1">
                  Low-resource languages lacking formal native-speaker benchmark validation are
                  explicitly marked &ldquo;Awaiting Validation&rdquo;.
                </p>
              </div>
              <div className="flex items-center gap-5 text-xs text-slate-300">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Verified Sample Set
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#E5A93C]" />
                  Awaiting Validation
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-2 divide-y divide-white/5">
              {SCHEDULED_LANGUAGES.map((lang) => {
                const count = countsByLang.get(lang.id) ?? 0;
                const awaiting = lang.coverageStatus === 'awaiting_validation';
                return (
                  <div
                    key={lang.id}
                    className="py-4 flex flex-col justify-between gap-2.5 border-b border-white/10"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-1 h-4 shrink-0"
                            style={{ backgroundColor: lang.color }}
                          />
                          <span className="text-base font-semibold text-slate-100 truncate">
                            {lang.scheduledIndex ? `${lang.scheduledIndex}. ` : ''}
                            {lang.name}
                          </span>
                        </div>
                        <span className="font-mono tabular-nums text-xs text-slate-400 shrink-0">
                          {count} {count === 1 ? 'sample' : 'samples'}
                        </span>
                      </div>

                      <div
                        className={`mt-1.5 text-xl text-slate-100 indic-text ${
                          lang.rtl ? 'rtl-script text-right' : ''
                        }`}
                      >
                        {lang.nativeName}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {lang.script} · {lang.family} {lang.rtl ? '· RTL' : ''}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs pt-1">
                      <span
                        className={`flex items-center gap-1.5 ${
                          awaiting ? 'text-[#E5A93C]' : 'text-emerald-400'
                        }`}
                      >
                        {awaiting ? (
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {awaiting ? 'Awaiting Validation' : 'Verified'}
                      </span>

                      <button
                        type="button"
                        onClick={() => onFilterLanguageInUniverse(lang.id)}
                        className="text-[#60A5FA] hover:text-white font-medium whitespace-nowrap cursor-pointer"
                      >
                        Filter in 3D →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Corpus Sample Browser */}
          <section aria-labelledby="browser-heading" className="pt-6 border-t border-white/10 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 id="browser-heading" className="font-display text-2xl font-semibold text-slate-50">
                Corpus Browser ({filteredSamples.length} samples)
              </h2>

              <div className="flex flex-wrap items-center gap-3">
                <div className="w-56">
                  <LanguageMatrixPicker
                    value={langFilter}
                    allowAll
                    allLabel="All Languages"
                    onChange={(v) => setLangFilter(v)}
                    ariaLabel="Filter corpus browser by language"
                    compact
                  />
                </div>

                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value as SubjectDomain | 'all')}
                  aria-label="Filter corpus browser by subject"
                  className="rounded-md border border-white/15 bg-[#0D1017] px-3.5 py-2 text-sm text-slate-200"
                >
                  <option value="all">All Subjects</option>
                  {[
                    'Education',
                    'Science',
                    'Culture',
                    'Geography',
                    'History',
                    'Technology',
                    'Agriculture',
                    'Literature',
                    'Everyday communication',
                    'Environment',
                  ].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="divide-y divide-white/10 max-h-[480px] overflow-y-auto border-y border-white/10">
              {filteredSamples.map((s) => {
                const meta = getLanguageMeta(s.language);
                return (
                  <div
                    key={s.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span
                          className="w-1 h-3.5 shrink-0"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span className="font-semibold text-slate-200">{meta.name}</span>
                        <span>·</span>
                        <span>{s.subject}</span>
                        <span>·</span>
                        <span>{s.license}</span>
                        <span>·</span>
                        <span
                          className={
                            s.verificationStatus === 'awaiting_validation'
                              ? 'text-[#E5A93C]'
                              : 'text-emerald-400'
                          }
                        >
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

                    <button
                      type="button"
                      onClick={() => onInspectSample(s)}
                      className="self-start sm:self-center px-3.5 py-2 rounded-md border border-white/15 text-sm text-slate-200 hover:border-[#E5A93C] hover:text-[#E5A93C] flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      Inspect <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        /* PARAM 2 ARCHITECTURE & METHODOLOGY TAB */
        <div className="space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 pb-8 border-b border-white/10">
            <section className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#60A5FA]">
                01. BharatGen Param 2 Embedding Operations
              </h2>
              <p className="text-base text-slate-300 leading-relaxed">
                Every semantic representation originates exclusively from BharatGen Param 2
                Embedding. Zero LLMs, generative APIs, rerankers, or AI translation services are
                used anywhere in the runtime pipeline.
              </p>
              <dl className="divide-y divide-white/10 border-t border-white/10 text-sm">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-400">Documented Model ID</dt>
                  <dd className="font-mono text-slate-100">{payload.modelId}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-400">Gateway Alias</dt>
                  <dd className="font-mono text-slate-100">
                    {apiStatus?.apiModelAlias || payload.apiModelAlias}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-400">Native Vector Space</dt>
                  <dd className="text-slate-100">2048-d L2-normalized embeddings</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-400">Matryoshka Dimensions</dt>
                  <dd className="font-mono text-slate-100">2048, 1024, 512, 256, 128</dd>
                </div>
              </dl>
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#E5A93C]">
                02. Deterministic Mathematical Processing
              </h2>
              <p className="text-base text-slate-300 leading-relaxed">
                All 3D spatial projections, clustering structures, similarity matrices, and
                baselines are computed deterministically from Param 2 vectors.
              </p>
              <dl className="divide-y divide-white/10 border-t border-white/10 text-sm">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-400">Similarity & Distance</dt>
                  <dd className="font-mono text-slate-100">u · v & Euclidean ||u − v||₂</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-400">3D Manifold Projection</dt>
                  <dd className="text-slate-100 text-right">
                    UMAP (cosine) & Dual Gram PCA (
                    {payload.pcaExplainedVariance.map((v) => `${(v * 100).toFixed(1)}%`).join(', ')})
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-400">Live Thought Placement</dt>
                  <dd className="text-slate-100">k-NN cosine barycentric projection</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-400">Clustering & Baseline</dt>
                  <dd className="text-slate-100">K-means++, DBSCAN, HDBSCAN, TF-IDF</dd>
                </div>
              </dl>
            </section>
          </div>

          <section className="space-y-4 max-w-4xl">
            <h2 className="font-display text-2xl font-semibold text-slate-50">
              03. Scientific Limitations & Language Coverage Honesty
            </h2>
            <p className="text-base text-slate-300 leading-relaxed">
              Cross-language proximity in embedding space reflects conceptual and topical alignment
              learned by Param 2—it does not guarantee literal or grammatical translation.
            </p>
            <p className="text-base text-slate-300 leading-relaxed">
              India&apos;s 22 constitutionally scheduled languages span four major language families
              (Indo-Aryan, Dravidian, Sino-Tibetan, and Austroasiatic) and over a dozen scripts
              including right-to-left Perso-Arabic (Urdu, Kashmiri, Sindhi), Ol Chiki (Santali), and
              Meitei Mayek (Manipuri). Lower-resource scheduled languages lacking broad human-verified
              retrieval benchmarks are explicitly marked <strong>Awaiting Validation</strong> rather
              than extrapolating performance from high-resource languages.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
