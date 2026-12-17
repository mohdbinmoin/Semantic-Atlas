import { useMemo, useState } from 'react';
import { ArrowRightLeft, Crosshair, X } from 'lucide-react';
import type { HydratedCorpusSample, ProjectionMode } from '../types/atlas';
import { getLanguageMeta } from '../lib/languages';
import { cosineSimilarity, euclideanDistance, findNearestNeighbours } from '../lib/math';

interface SampleInspectorPanelProps {
  sample: HydratedCorpusSample;
  corpus: HydratedCorpusSample[];
  projectionMode: ProjectionMode;
  onClose: () => void;
  onSelectSample: (sample: HydratedCorpusSample) => void;
  onFocusSample: (sampleId: string) => void;
  onLaunchBridge: (sample: HydratedCorpusSample) => void;
}

export function SampleInspectorPanel({
  sample,
  corpus,
  projectionMode,
  onClose,
  onSelectSample,
  onFocusSample,
  onLaunchBridge,
}: SampleInspectorPanelProps) {
  const [compareId, setCompareId] = useState<string>('');
  const langMeta = getLanguageMeta(sample.language);

  const sampleIndex = useMemo(
    () => corpus.findIndex((s) => s.id === sample.id),
    [corpus, sample.id],
  );

  const allNeighbours = useMemo(
    () => findNearestNeighbours(sample.vector, corpus, 12, sampleIndex),
    [sample.vector, corpus, sampleIndex],
  );

  const crossLangNeighbours = useMemo(
    () => allNeighbours.filter((n) => n.item.language !== sample.language).slice(0, 5),
    [allNeighbours, sample.language],
  );

  const compareSample = useMemo(
    () => corpus.find((s) => s.id === compareId) ?? null,
    [corpus, compareId],
  );

  const comparisonMetrics = useMemo(() => {
    if (!compareSample) return null;
    return {
      cosine: cosineSimilarity(sample.vector, compareSample.vector),
      euclidean: euclideanDistance(sample.vector, compareSample.vector),
    };
  }, [sample.vector, compareSample]);

  const coords = projectionMode === 'umap3d' ? sample.umap3d : sample.pca3d;

  return (
    <aside
      aria-label="Sample semantic inspector"
      className="fixed z-30 inset-x-2 bottom-16 top-auto max-h-[64vh] sm:inset-auto sm:right-5 sm:top-20 sm:bottom-6 sm:max-h-none sm:w-[440px] rounded-md border border-white/15 bg-[#0A0D14]/95 flex flex-col overflow-hidden shadow-2xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="w-1 h-5 shrink-0"
            style={{ backgroundColor: langMeta.color }}
          />
          <span className="font-display text-lg font-semibold text-slate-50 truncate">
            {langMeta.name}
          </span>
          <span className="text-base text-slate-400 truncate indic-text">
            {langMeta.nativeName}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onFocusSample(sample.id)}
            title="Focus camera on sample"
            aria-label="Focus camera on sample"
            className="p-2 rounded text-slate-400 hover:text-[#E5A93C] hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Crosshair className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sample inspector"
            className="p-2 rounded text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable body — clean hairline separation, generous Indic legibility, zero nested card clutter */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
        {/* Primary Multilingual Sample Text */}
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-2.5">
            <span className="text-slate-200 font-medium">{sample.subject}</span>
            <span aria-hidden="true">·</span>
            <span>{langMeta.script}</span>
            <span aria-hidden="true">·</span>
            <span>
              {sample.origin === 'live_param2_api' ? 'Live Param 2 API' : 'Cached Param 2'}
            </span>
          </div>
          <p
            className={`text-xl text-slate-50 leading-relaxed indic-text ${
              langMeta.rtl ? 'rtl-script text-right' : ''
            }`}
          >
            {sample.text}
          </p>
        </div>

        {/* Technical Metadata Grid */}
        <div className="grid grid-cols-2 gap-y-4 gap-x-6 pt-5 border-t border-white/10 text-sm">
          <div>
            <div className="text-xs text-slate-400">Embedding Vector</div>
            <div className="font-mono tabular-nums text-base font-semibold text-slate-100 mt-0.5">
              {sample.dimension}-d
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Local Density</div>
            <div className="font-mono tabular-nums text-base font-semibold text-slate-100 mt-0.5">
              {(sample.localDensity * 100).toFixed(1)}%
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">K-means / DBSCAN</div>
            <div className="font-mono tabular-nums text-sm text-slate-200 mt-0.5">
              Cluster {String(sample.clusterKmeans + 1).padStart(2, '0')} /{' '}
              {sample.clusterDbscan === -1
                ? 'Outlier'
                : `D${String(sample.clusterDbscan + 1).padStart(2, '0')}`}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">
              {projectionMode === 'umap3d' ? 'UMAP 3D' : 'PCA 3D'}
            </div>
            <div className="font-mono tabular-nums text-sm text-slate-200 mt-0.5">
              {coords.x.toFixed(2)}, {coords.y.toFixed(2)}, {coords.z.toFixed(2)}
            </div>
          </div>
        </div>

        {/* Provenance & Direct Bridge Action */}
        <div className="pt-5 border-t border-white/10 space-y-4">
          <div className="text-xs text-slate-400 space-y-1.5">
            <div className="flex justify-between gap-3">
              <span>Dataset</span>
              <span className="text-slate-200 text-right">{sample.source}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span>License & Status</span>
              <span className="text-slate-200 text-right">
                {sample.license} ·{' '}
                {sample.verificationStatus === 'verified'
                  ? 'Verified'
                  : sample.verificationStatus === 'awaiting_validation'
                    ? 'Awaiting Validation'
                    : 'Curated Sample'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onLaunchBridge(sample)}
            className="w-full py-2.5 px-4 rounded-md bg-[#E5A93C] text-slate-950 text-sm font-semibold hover:bg-[#eab654] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowRightLeft className="w-4 h-4" />
            Bridge Across 22 Languages
          </button>
        </div>

        {/* Cross-Language Nearest Neighbours (unboxed hairline rows) */}
        <div className="pt-5 border-t border-white/10">
          <h3 className="text-sm font-semibold text-slate-100 mb-3">
            Cross-Language Semantic Neighbours
          </h3>
          <div className="divide-y divide-white/10">
            {crossLangNeighbours.map(({ item, cosineSimilarity: sim }) => {
              const nMeta = getLanguageMeta(item.language);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectSample(item);
                    onFocusSample(item.id);
                  }}
                  className="w-full text-left py-3 hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="flex items-center gap-2 text-slate-200 font-medium">
                      <span
                        className="w-1 h-3.5 shrink-0"
                        style={{ backgroundColor: nMeta.color }}
                      />
                      {nMeta.name} · {nMeta.nativeName}
                    </span>
                    <span className="font-mono tabular-nums text-[#60A5FA] font-semibold">
                      cos {sim.toFixed(4)}
                    </span>
                  </div>
                  <p
                    className={`text-sm text-slate-200 line-clamp-2 indic-text ${
                      nMeta.rtl ? 'rtl-script text-right' : ''
                    }`}
                  >
                    {item.text}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pairwise Comparison */}
        <div className="pt-5 border-t border-white/10 space-y-3">
          <label
            htmlFor="compare-sample-select"
            className="block text-sm font-semibold text-slate-100"
          >
            Pairwise Distance Comparison
          </label>
          <select
            id="compare-sample-select"
            value={compareId}
            onChange={(e) => setCompareId(e.target.value)}
            className="w-full rounded-md border border-white/15 bg-[#0D1017] px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-[#E5A93C]"
          >
            <option value="">Choose another sentence to compare…</option>
            {corpus
              .filter((s) => s.id !== sample.id)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  [{getLanguageMeta(s.language).name}] {s.text.slice(0, 52)}
                </option>
              ))}
          </select>
          {compareSample && comparisonMetrics && (
            <div className="pt-2 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Cosine Similarity</span>
                <span className="font-mono tabular-nums text-[#60A5FA] font-semibold">
                  {comparisonMetrics.cosine.toFixed(6)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Euclidean Distance</span>
                <span className="font-mono tabular-nums text-[#E5A93C] font-semibold">
                  {comparisonMetrics.euclidean.toFixed(6)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
