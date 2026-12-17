import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { HydratedCorpusSample } from '../types/atlas';
import { getLanguageMeta } from '../lib/languages';
import {
  computeSilhouetteScore,
  dbscanCluster,
  hdbscanApproxCluster,
  kMeansCluster,
} from '../lib/math';
import { PrecisionStepper } from './ObservatoryControls';

interface ClusterExplorerProps {
  corpus: HydratedCorpusSample[];
  onInspectSample: (sample: HydratedCorpusSample) => void;
}

const CLUSTER_PALETTE = [
  '#E5A93C',
  '#60A5FA',
  '#38BDF8',
  '#34D399',
  '#FB923C',
  '#F472B6',
  '#A3E635',
  '#818CF8',
  '#FACC15',
  '#2DD4BF',
  '#FB7185',
  '#4ADE80',
  '#94A3B8',
];

export function ClusterExplorer({ corpus, onInspectSample }: ClusterExplorerProps) {
  const [algorithm, setAlgorithm] = useState<'kmeans' | 'dbscan' | 'hdbscan'>('kmeans');
  const [kClusters, setKClusters] = useState(10);
  const [dbscanEps, setDbscanEps] = useState(0.26);
  const [dbscanMinPts, setDbscanMinPts] = useState(3);
  const [hdbMinSize, setHdbMinSize] = useState(4);
  const [selectedClusterId, setSelectedClusterId] = useState<number | 'all'>('all');

  const clusterResult = useMemo(() => {
    const vectors = corpus.map((s) => s.vector);
    let assignments: number[];
    let outlierCount = 0;

    if (algorithm === 'kmeans') {
      assignments = kMeansCluster(vectors, kClusters).assignments;
    } else if (algorithm === 'dbscan') {
      const db = dbscanCluster(vectors, dbscanEps, dbscanMinPts);
      assignments = db.assignments;
      outlierCount = db.outlierCount;
    } else {
      const hdb = hdbscanApproxCluster(vectors, hdbMinSize);
      assignments = hdb.assignments;
      outlierCount = hdb.outlierCount;
    }

    const silhouette = computeSilhouetteScore(vectors, assignments);
    const groups = new Map<number, HydratedCorpusSample[]>();
    assignments.forEach((cid, idx) => {
      const arr = groups.get(cid) ?? [];
      arr.push(corpus[idx]);
      groups.set(cid, arr);
    });

    const sortedClusterIds = Array.from(groups.keys()).sort((a, b) => {
      if (a === -1) return 1;
      if (b === -1) return -1;
      return a - b;
    });

    return {
      assignments,
      silhouette,
      outlierCount,
      clusterCount: sortedClusterIds.filter((id) => id >= 0).length,
      groups,
      sortedClusterIds,
    };
  }, [corpus, algorithm, kClusters, dbscanEps, dbscanMinPts, hdbMinSize]);

  return (
    <div className="min-h-screen pt-20 pb-24 md:pb-16 px-5 sm:px-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="py-8 border-b border-white/10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-50">
            Cluster Explorer
          </h1>
          <p className="text-base text-slate-300 mt-2 max-w-2xl leading-relaxed">
            Run conventional K-means++, DBSCAN, and density clustering directly on 2048-d
            BharatGen Param 2 vectors. Groups are numbered objectively with representative
            multilingual samples—never AI-generated titles.
          </p>
        </div>

        <div className="flex items-center gap-6 border-b border-white/10 lg:border-b-0">
          {(
            [
              ['kmeans', 'K-means++'],
              ['dbscan', 'DBSCAN'],
              ['hdbscan', 'HDBSCAN Density'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setAlgorithm(id);
                setSelectedClusterId('all');
              }}
              className={`relative py-2.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                algorithm === id
                  ? 'text-[#E5A93C]'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {label}
              {algorithm === id && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#E5A93C]" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Asymmetric Observatory Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mt-8">
        {/* Left Calibration Column */}
        <div className="lg:col-span-4 space-y-8">
          <div className="space-y-6">
            <h2 className="text-base font-semibold text-slate-100">
              Algorithm Parameters
            </h2>

            {algorithm === 'kmeans' && (
              <PrecisionStepper
                label="Clusters (k)"
                value={kClusters}
                min={4}
                max={14}
                step={1}
                onChange={setKClusters}
                ariaLabel="Number of K-means clusters"
              />
            )}

            {algorithm === 'dbscan' && (
              <div className="space-y-5">
                <PrecisionStepper
                  label="Cosine Distance ε"
                  value={dbscanEps}
                  min={0.1}
                  max={0.45}
                  step={0.01}
                  formatValue={(v) => v.toFixed(2)}
                  onChange={setDbscanEps}
                  ariaLabel="DBSCAN epsilon cosine distance"
                />
                <PrecisionStepper
                  label="Minimum Points"
                  value={dbscanMinPts}
                  min={2}
                  max={6}
                  step={1}
                  onChange={setDbscanMinPts}
                  ariaLabel="DBSCAN minimum points"
                />
              </div>
            )}

            {algorithm === 'hdbscan' && (
              <PrecisionStepper
                label="Minimum Cluster Size"
                value={hdbMinSize}
                min={3}
                max={8}
                step={1}
                onChange={setHdbMinSize}
                ariaLabel="HDBSCAN minimum cluster size"
              />
            )}

            {/* Live Computed Metrics */}
            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/10">
              <div>
                <div className="text-xs text-slate-400">Clusters</div>
                <div className="font-mono tabular-nums text-2xl text-slate-50 font-semibold mt-1">
                  {clusterResult.clusterCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Outliers</div>
                <div className="font-mono tabular-nums text-2xl text-[#E5A93C] font-semibold mt-1">
                  {clusterResult.outlierCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Silhouette</div>
                <div className="font-mono tabular-nums text-2xl text-[#60A5FA] font-semibold mt-1">
                  {clusterResult.silhouette !== null
                    ? clusterResult.silhouette.toFixed(3)
                    : 'N/A'}
                </div>
              </div>
            </div>
          </div>

          {/* 2D UMAP Cluster Projection Slice */}
          <div className="pt-6 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-100">UMAP X-Y Cluster Slice</span>
              <span className="font-mono text-xs text-slate-400">2048-d → 2D</span>
            </div>
            <svg
              viewBox="-20 -20 40 40"
              className="w-full h-64 rounded-md bg-[#0A0D14] border border-white/10"
              role="img"
              aria-label="Cluster scatter plot"
            >
              <line x1="-20" y1="0" x2="20" y2="0" stroke="rgba(148,163,184,0.14)" strokeWidth="0.15" />
              <line x1="0" y1="-20" x2="0" y2="20" stroke="rgba(148,163,184,0.14)" strokeWidth="0.15" />
              {corpus.map((s, idx) => {
                const cid = clusterResult.assignments[idx];
                const isOutlier = cid < 0;
                const color = isOutlier
                  ? '#E5A93C'
                  : CLUSTER_PALETTE[cid % CLUSTER_PALETTE.length];
                const dimmed = selectedClusterId !== 'all' && selectedClusterId !== cid;
                return (
                  <circle
                    key={s.id}
                    cx={s.umap3d.x}
                    cy={-s.umap3d.y}
                    r={isOutlier ? 0.56 : 0.72}
                    fill={color}
                    fillOpacity={dimmed ? 0.14 : 0.92}
                    className="cursor-pointer"
                    onClick={() => setSelectedClusterId(cid)}
                  >
                    <title>
                      {isOutlier ? 'Outlier' : `Cluster ${cid + 1}`} · {getLanguageMeta(s.language).name}:{' '}
                      {s.text.slice(0, 60)}
                    </title>
                  </circle>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right Open Cluster Directory */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-white/10">
            <button
              type="button"
              onClick={() => setSelectedClusterId('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border cursor-pointer ${
                selectedClusterId === 'all'
                  ? 'border-[#E5A93C] bg-[#E5A93C]/10 text-[#E5A93C]'
                  : 'border-white/15 bg-[#0D1017] text-slate-300'
              }`}
            >
              All Groups ({clusterResult.sortedClusterIds.length})
            </button>
            {clusterResult.sortedClusterIds.map((cid) => (
              <button
                key={cid}
                type="button"
                onClick={() => setSelectedClusterId(cid)}
                className={`px-3 py-1.5 rounded-md text-xs border font-mono cursor-pointer ${
                  selectedClusterId === cid
                    ? 'border-[#E5A93C] bg-[#E5A93C]/10 text-[#E5A93C]'
                    : 'border-white/15 bg-[#0D1017] text-slate-300'
                }`}
              >
                {cid === -1 ? 'Outliers' : `C${String(cid + 1).padStart(2, '0')}`} (
                {clusterResult.groups.get(cid)?.length ?? 0})
              </button>
            ))}
          </div>

          <div className="divide-y divide-white/10">
            {clusterResult.sortedClusterIds
              .filter((cid) => selectedClusterId === 'all' || selectedClusterId === cid)
              .map((cid) => {
                const members = clusterResult.groups.get(cid) ?? [];
                const isOutlier = cid === -1;
                const color = isOutlier
                  ? '#E5A93C'
                  : CLUSTER_PALETTE[cid % CLUSTER_PALETTE.length];
                const uniqueLangs = Array.from(new Set(members.map((m) => m.language)));

                return (
                  <div key={cid} className="py-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span
                          className="w-1.5 h-5 shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <h3 className="font-display text-xl font-semibold text-slate-50">
                          {isOutlier
                            ? 'Unassigned Density Outliers'
                            : `Cluster ${String(cid + 1).padStart(2, '0')}`}
                        </h3>
                      </div>
                      <span className="font-mono tabular-nums text-sm text-slate-400">
                        {members.length} samples · {uniqueLangs.length} languages
                      </span>
                    </div>

                    <div className="text-xs text-slate-400">
                      Languages represented:{' '}
                      {uniqueLangs
                        .slice(0, 8)
                        .map((id) => getLanguageMeta(id).name)
                        .join(' · ')}
                      {uniqueLangs.length > 8 ? ` +${uniqueLangs.length - 8} more` : ''}
                    </div>

                    <div className="space-y-2.5 pt-1">
                      {members.slice(0, 4).map((m) => {
                        const meta = getLanguageMeta(m.language);
                        return (
                          <div
                            key={m.id}
                            className="flex items-center justify-between gap-4 text-base"
                          >
                            <span className="text-slate-200 truncate indic-text">
                              <span className="text-xs font-mono text-slate-400 mr-2">
                                {meta.name}
                              </span>
                              {m.text}
                            </span>
                            <button
                              type="button"
                              onClick={() => onInspectSample(m)}
                              title="Focus sample in 3D Universe"
                              aria-label={`Inspect ${meta.name} sample in Universe`}
                              className="p-2 rounded border border-white/15 text-slate-300 hover:border-[#E5A93C] hover:text-[#E5A93C] shrink-0 cursor-pointer"
                            >
                              <ArrowUpRight className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                      {members.length > 4 && (
                        <div className="text-xs text-slate-500">
                          +{members.length - 4} additional multilingual samples in this cluster
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
}
