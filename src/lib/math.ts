import type { HydratedCorpusSample, Point3D } from '../types/atlas';

export type NumericVector = number[] | Float32Array;

export function decodeBase64Float32(base64: string): Float32Array {
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(base64, 'base64');
    return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Float32Array(bytes.buffer);
}

export function encodeFloat32Base64(vec: NumericVector): string {
  const f32 = vec instanceof Float32Array ? vec : new Float32Array(vec);
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(f32.buffer, f32.byteOffset, f32.byteLength).toString('base64');
  }
  const bytes = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function l2Norm(vec: NumericVector): number {
  let sum = 0;
  for (let i = 0; i < vec.length; i++) {
    sum += vec[i] * vec[i];
  }
  return Math.sqrt(sum);
}

export function l2Normalize(vec: NumericVector): Float32Array {
  const out = new Float32Array(vec.length);
  const norm = l2Norm(vec);
  if (norm === 0) return out;
  for (let i = 0; i < vec.length; i++) {
    out[i] = vec[i] / norm;
  }
  return out;
}

export function cosineSimilarity(a: NumericVector, b: NumericVector): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    const va = a[i];
    const vb = b[i];
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return Math.max(-1, Math.min(1, dot / denom));
}

export function euclideanDistance(a: NumericVector, b: NumericVector): number {
  const len = Math.min(a.length, b.length);
  let sum = 0;
  for (let i = 0; i < len; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

export function computeSimilarityMatrix(vectors: NumericVector[]): number[][] {
  const n = vectors.length;
  const matrix: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    matrix[i][i] = 1;
    for (let j = i + 1; j < n; j++) {
      const sim = cosineSimilarity(vectors[i], vectors[j]);
      matrix[i][j] = sim;
      matrix[j][i] = sim;
    }
  }
  return matrix;
}

export interface NearestNeighbourMatch<T> {
  item: T;
  index: number;
  cosineSimilarity: number;
  euclideanDistance: number;
}

export function findNearestNeighbours<T extends { vector: NumericVector }>(
  queryVector: NumericVector,
  items: T[],
  topK = 8,
  excludeIndex = -1,
): NearestNeighbourMatch<T>[] {
  const results: NearestNeighbourMatch<T>[] = [];
  for (let i = 0; i < items.length; i++) {
    if (i === excludeIndex) continue;
    const sim = cosineSimilarity(queryVector, items[i].vector);
    const dist = euclideanDistance(queryVector, items[i].vector);
    results.push({
      item: items[i],
      index: i,
      cosineSimilarity: sim,
      euclideanDistance: dist,
    });
  }
  results.sort((a, b) => b.cosineSimilarity - a.cosineSimilarity);
  return results.slice(0, topK);
}

/**
 * Deterministic K-means++ clustering on normalized embeddings using cosine distance (1 - cos).
 */
export function kMeansCluster(
  vectors: NumericVector[],
  k: number,
  maxIterations = 30,
): { assignments: number[]; centroids: Float32Array[]; inertia: number } {
  const n = vectors.length;
  if (n === 0) return { assignments: [], centroids: [], inertia: 0 };
  const clampedK = Math.max(1, Math.min(k, n));
  const dim = vectors[0].length;

  // Deterministic K-means++ initialization seeded from index 0
  const centroids: Float32Array[] = [];
  centroids.push(l2Normalize(vectors[0]));

  const minDists = new Float64Array(n).fill(Infinity);
  for (let c = 1; c < clampedK; c++) {
    let bestIdx = 0;
    let bestDist = -1;
    for (let i = 0; i < n; i++) {
      const dist = 1 - cosineSimilarity(vectors[i], centroids[c - 1]);
      if (dist < minDists[i]) minDists[i] = dist;
      if (minDists[i] > bestDist) {
        bestDist = minDists[i];
        bestIdx = i;
      }
    }
    centroids.push(l2Normalize(vectors[bestIdx]));
  }

  const assignments = new Array<number>(n).fill(0);
  for (let iter = 0; iter < maxIterations; iter++) {
    let changed = false;
    for (let i = 0; i < n; i++) {
      let bestCluster = 0;
      let bestSim = -Infinity;
      for (let c = 0; c < clampedK; c++) {
        const sim = cosineSimilarity(vectors[i], centroids[c]);
        if (sim > bestSim) {
          bestSim = sim;
          bestCluster = c;
        }
      }
      if (assignments[i] !== bestCluster) {
        assignments[i] = bestCluster;
        changed = true;
      }
    }

    const sums = Array.from({ length: clampedK }, () => new Float64Array(dim));
    const counts = new Int32Array(clampedK);
    for (let i = 0; i < n; i++) {
      const c = assignments[i];
      counts[c]++;
      const vec = vectors[i];
      for (let d = 0; d < dim; d++) {
        sums[c][d] += vec[d];
      }
    }

    for (let c = 0; c < clampedK; c++) {
      if (counts[c] > 0) {
        centroids[c] = l2Normalize(Array.from(sums[c]));
      }
    }

    if (!changed) break;
  }

  let inertia = 0;
  for (let i = 0; i < n; i++) {
    const dist = 1 - cosineSimilarity(vectors[i], centroids[assignments[i]]);
    inertia += dist * dist;
  }

  return { assignments, centroids, inertia };
}

/**
 * DBSCAN density clustering using cosine distance (1 - cosineSimilarity).
 * Points not reachable from any dense core are assigned cluster -1 (outlier/noise).
 */
export function dbscanCluster(
  vectors: NumericVector[],
  epsCosineDist = 0.25,
  minPts = 3,
): { assignments: number[]; clusterCount: number; outlierCount: number } {
  const n = vectors.length;
  const assignments = new Array<number>(n).fill(-2); // -2 = unvisited, -1 = noise

  // Precompute cosine distance matrix
  const distMatrix: Float32Array[] = Array.from({ length: n }, () => new Float32Array(n));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = 1 - cosineSimilarity(vectors[i], vectors[j]);
      distMatrix[i][j] = d;
      distMatrix[j][i] = d;
    }
  }

  const regionQuery = (idx: number): number[] => {
    const neighbors: number[] = [];
    const row = distMatrix[idx];
    for (let j = 0; j < n; j++) {
      if (row[j] <= epsCosineDist) neighbors.push(j);
    }
    return neighbors;
  };

  let clusterId = 0;
  for (let i = 0; i < n; i++) {
    if (assignments[i] !== -2) continue;
    const neighbors = regionQuery(i);
    if (neighbors.length < minPts) {
      assignments[i] = -1;
      continue;
    }

    assignments[i] = clusterId;
    const queue = [...neighbors];
    const inQueue = new Set(queue);

    for (let q = 0; q < queue.length; q++) {
      const pt = queue[q];
      if (assignments[pt] === -1) {
        assignments[pt] = clusterId;
      }
      if (assignments[pt] !== -2) continue;
      assignments[pt] = clusterId;
      const ptNeighbors = regionQuery(pt);
      if (ptNeighbors.length >= minPts) {
        for (const nb of ptNeighbors) {
          if (!inQueue.has(nb)) {
            inQueue.add(nb);
            queue.push(nb);
          }
        }
      }
    }
    clusterId++;
  }

  const outlierCount = assignments.filter((a) => a === -1).length;
  return { assignments, clusterCount: clusterId, outlierCount };
}

/**
 * Density-based HDBSCAN-style clustering via core distance + mutual reachability
 * minimum spanning tree + adaptive density threshold pruning.
 */
export function hdbscanApproxCluster(
  vectors: NumericVector[],
  minClusterSize = 4,
): { assignments: number[]; clusterCount: number; outlierCount: number; coreDistances: number[] } {
  const n = vectors.length;
  if (n < minClusterSize) {
    return {
      assignments: new Array<number>(n).fill(-1),
      clusterCount: 0,
      outlierCount: n,
      coreDistances: new Array<number>(n).fill(1),
    };
  }

  const distMatrix: Float32Array[] = Array.from({ length: n }, () => new Float32Array(n));
  const coreDistances = new Array<number>(n).fill(0);
  const kCore = Math.max(1, Math.min(minClusterSize - 1, n - 1));

  for (let i = 0; i < n; i++) {
    const rowDists: number[] = [];
    for (let j = 0; j < n; j++) {
      const d = i === j ? 0 : 1 - cosineSimilarity(vectors[i], vectors[j]);
      distMatrix[i][j] = d;
      if (i !== j) rowDists.push(d);
    }
    rowDists.sort((a, b) => a - b);
    coreDistances[i] = rowDists[kCore - 1] ?? 1;
  }

  // Compute adaptive mutual reachability threshold from 65th percentile core distance
  const sortedCores = [...coreDistances].sort((a, b) => a - b);
  const refCore = sortedCores[Math.floor(sortedCores.length * 0.65)] ?? 0.3;
  const threshold = Math.max(0.05, refCore * 1.35);

  // Connected components over mutual reachability graph under adaptive threshold
  const visited = new Uint8Array(n);
  const rawClusters: number[][] = [];
  for (let i = 0; i < n; i++) {
    if (visited[i] || coreDistances[i] > threshold) continue;
    const comp: number[] = [];
    const stack = [i];
    visited[i] = 1;
    while (stack.length > 0) {
      const u = stack.pop()!;
      comp.push(u);
      for (let v = 0; v < n; v++) {
        if (visited[v]) continue;
        const mutualReach = Math.max(coreDistances[u], coreDistances[v], distMatrix[u][v]);
        if (mutualReach <= threshold) {
          visited[v] = 1;
          stack.push(v);
        }
      }
    }
    if (comp.length >= minClusterSize) {
      rawClusters.push(comp);
    }
  }

  const assignments = new Array<number>(n).fill(-1);
  rawClusters.forEach((comp, cIdx) => {
    for (const node of comp) assignments[node] = cIdx;
  });

  const outlierCount = assignments.filter((a) => a === -1).length;
  return {
    assignments,
    clusterCount: rawClusters.length,
    outlierCount,
    coreDistances,
  };
}

/**
 * Mean Silhouette Score using cosine distance (1 - cosineSimilarity).
 * Noise points (assignment === -1) are excluded per standard DBSCAN/HDBSCAN convention.
 */
export function computeSilhouetteScore(
  vectors: NumericVector[],
  assignments: number[],
): number | null {
  const validIndices = assignments
    .map((label, idx) => ({ label, idx }))
    .filter((entry) => entry.label >= 0);
  const uniqueClusters = new Set(validIndices.map((v) => v.label));
  if (uniqueClusters.size < 2 || validIndices.length < 3) return null;

  const clusterMembers = new Map<number, number[]>();
  for (const { label, idx } of validIndices) {
    const arr = clusterMembers.get(label) ?? [];
    arr.push(idx);
    clusterMembers.set(label, arr);
  }

  let totalSilhouette = 0;
  let counted = 0;

  for (const { label, idx } of validIndices) {
    const ownMembers = clusterMembers.get(label) ?? [];
    if (ownMembers.length <= 1) continue;

    let aSum = 0;
    for (const otherIdx of ownMembers) {
      if (otherIdx === idx) continue;
      aSum += 1 - cosineSimilarity(vectors[idx], vectors[otherIdx]);
    }
    const a = aSum / (ownMembers.length - 1);

    let b = Infinity;
    for (const [otherLabel, members] of clusterMembers.entries()) {
      if (otherLabel === label || members.length === 0) continue;
      let bSum = 0;
      for (const otherIdx of members) {
        bSum += 1 - cosineSimilarity(vectors[idx], vectors[otherIdx]);
      }
      const meanDist = bSum / members.length;
      if (meanDist < b) b = meanDist;
    }

    if (!Number.isFinite(b)) continue;
    const denom = Math.max(a, b);
    const s = denom === 0 ? 0 : (b - a) / denom;
    totalSilhouette += s;
    counted++;
  }

  return counted > 0 ? totalSilhouette / counted : null;
}

export interface AnomalyMetric {
  index: number;
  meanKnnCosineDist: number;
  nearestNeighborSim: number;
  zScore: number;
}

export function computeAnomalyScores(vectors: NumericVector[], k = 5): AnomalyMetric[] {
  const n = vectors.length;
  if (n < 2) return [];
  const kEff = Math.min(k, n - 1);
  const raw = new Array<{ index: number; meanDist: number; maxSim: number }>(n);

  for (let i = 0; i < n; i++) {
    const dists: number[] = [];
    let maxSim = -1;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const sim = cosineSimilarity(vectors[i], vectors[j]);
      if (sim > maxSim) maxSim = sim;
      dists.push(1 - sim);
    }
    dists.sort((a, b) => a - b);
    let sum = 0;
    for (let t = 0; t < kEff; t++) sum += dists[t];
    raw[i] = { index: i, meanDist: sum / kEff, maxSim };
  }

  const mean = raw.reduce((s, r) => s + r.meanDist, 0) / n;
  const variance = raw.reduce((s, r) => s + (r.meanDist - mean) ** 2, 0) / n;
  const std = Math.sqrt(variance) || 1e-6;

  return raw
    .map((r) => ({
      index: r.index,
      meanKnnCosineDist: r.meanDist,
      nearestNeighborSim: r.maxSim,
      zScore: (r.meanDist - mean) / std,
    }))
    .sort((a, b) => b.zScore - a.zScore);
}

/**
 * Local k-NN similarity-weighted projection approximation for placing newly embedded
 * live user thoughts into the precomputed 3D coordinate space without retraining UMAP/PCA.
 */
export function projectPointIntoSpace(
  queryVector: NumericVector,
  corpus: HydratedCorpusSample[],
  mode: 'umap3d' | 'pca3d' = 'umap3d',
  k = 6,
): Point3D {
  if (corpus.length === 0) return { x: 0, y: 0, z: 0 };
  const matches = findNearestNeighbours(queryVector, corpus, Math.min(k, corpus.length));
  let weightSum = 0;
  let x = 0;
  let y = 0;
  let z = 0;

  for (const m of matches) {
    // Exponential sharpening on positive cosine similarity so close semantic anchors dominate
    const sim = Math.max(0.01, m.cosineSimilarity);
    const weight = Math.pow(sim, 4);
    const pt = mode === 'umap3d' ? m.item.umap3d : m.item.pca3d;
    x += pt.x * weight;
    y += pt.y * weight;
    z += pt.z * weight;
    weightSum += weight;
  }

  if (weightSum === 0) return { x: 0, y: 0, z: 0 };
  // Slight radial offset proportional to novelty (1 - top1 similarity) so novel thoughts don't sit identically on top of an existing point
  const topSim = matches[0]?.cosineSimilarity ?? 1;
  const noveltyOffset = Math.max(0, 1 - topSim) * 1.8;
  return {
    x: x / weightSum + noveltyOffset * 0.45,
    y: y / weightSum + noveltyOffset * 0.35,
    z: z / weightSum - noveltyOffset * 0.3,
  };
}

/**
 * Conventional character + word n-gram TF-IDF baseline for empirical comparison against Param 2.
 */
export function computeTfIdfBaseline(texts: string[]): {
  vectors: Float32Array[];
  vocabularySize: number;
} {
  const tokenize = (text: string): string[] => {
    const clean = text.toLowerCase().trim();
    const words = clean.split(/[\s.,!?;:"'()\[\]।॥]+/).filter(Boolean);
    const grams: string[] = [...words];
    // Add character 3-grams to give TF-IDF the fairest possible shot on related Indo-Aryan/Dravidian morphology
    for (const w of words) {
      if (w.length >= 3) {
        for (let i = 0; i <= w.length - 3; i++) {
          grams.push('#' + w.slice(i, i + 3));
        }
      }
    }
    return grams;
  };

  const docTokens = texts.map(tokenize);
  const df = new Map<string, number>();
  for (const tokens of docTokens) {
    const unique = new Set(tokens);
    for (const tok of unique) {
      df.set(tok, (df.get(tok) ?? 0) + 1);
    }
  }

  const vocab = Array.from(df.keys());
  const vocabIndex = new Map<string, number>();
  vocab.forEach((tok, idx) => vocabIndex.set(tok, idx));

  const nDocs = texts.length;
  const vectors = docTokens.map((tokens) => {
    const vec = new Float32Array(vocab.length);
    const tf = new Map<string, number>();
    for (const tok of tokens) {
      tf.set(tok, (tf.get(tok) ?? 0) + 1);
    }
    for (const [tok, count] of tf.entries()) {
      const idx = vocabIndex.get(tok)!;
      const idf = Math.log((1 + nDocs) / (1 + (df.get(tok) ?? 0))) + 1;
      vec[idx] = (1 + Math.log(count)) * idf;
    }
    return l2Normalize(vec);
  });

  return { vectors, vocabularySize: vocab.length };
}

export interface RetrievalMetrics {
  recallAt5: number;
  precisionAt5: number;
  crossLangAccuracy: number;
  clusterPurity: number;
}

/**
 * Evaluates retrieval quality using ground-truth conceptId labels (parallel/topic-aligned concepts).
 */
export function evaluateRetrieval(
  vectors: NumericVector[],
  metadata: Array<{ conceptId: string; language: string }>,
  clusterAssignments: number[],
): RetrievalMetrics {
  const n = vectors.length;
  if (n < 2) {
    return { recallAt5: 0, precisionAt5: 0, crossLangAccuracy: 0, clusterPurity: 0 };
  }

  // Count how many items share each conceptId
  const conceptCounts = new Map<string, number>();
  for (const m of metadata) {
    conceptCounts.set(m.conceptId, (conceptCounts.get(m.conceptId) ?? 0) + 1);
  }

  let recallSum = 0;
  let precisionSum = 0;
  let evalCount = 0;

  let crossLangHits = 0;
  let crossLangTotal = 0;

  const k = 5;
  for (let i = 0; i < n; i++) {
    const totalRelevant = (conceptCounts.get(metadata[i].conceptId) ?? 1) - 1;
    if (totalRelevant <= 0) continue;

    const sims: Array<{ idx: number; sim: number }> = [];
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      sims.push({ idx: j, sim: cosineSimilarity(vectors[i], vectors[j]) });
    }
    sims.sort((a, b) => b.sim - a.sim);

    const topK = sims.slice(0, k);
    let hits = 0;
    for (const m of topK) {
      if (metadata[m.idx].conceptId === metadata[i].conceptId) {
        hits++;
      }
    }

    recallSum += hits / Math.min(k, totalRelevant);
    precisionSum += hits / k;
    evalCount++;

    // Cross-language top-1 accuracy: among candidates in a DIFFERENT language, is the top-1 match the same concept?
    const diffLangCandidates = sims.filter(
      (m) => metadata[m.idx].language !== metadata[i].language,
    );
    const hasSameConceptOtherLang = diffLangCandidates.some(
      (m) => metadata[m.idx].conceptId === metadata[i].conceptId,
    );
    if (hasSameConceptOtherLang && diffLangCandidates.length > 0) {
      crossLangTotal++;
      if (metadata[diffLangCandidates[0].idx].conceptId === metadata[i].conceptId) {
        crossLangHits++;
      }
    }
  }

  // Cluster purity against conceptId
  const clusterConcepts = new Map<number, Map<string, number>>();
  let validClustered = 0;
  for (let i = 0; i < n; i++) {
    const c = clusterAssignments[i];
    if (c < 0) continue;
    validClustered++;
    const map = clusterConcepts.get(c) ?? new Map<string, number>();
    const cid = metadata[i].conceptId;
    map.set(cid, (map.get(cid) ?? 0) + 1);
    clusterConcepts.set(c, map);
  }

  let puritySum = 0;
  for (const map of clusterConcepts.values()) {
    let maxCount = 0;
    for (const count of map.values()) {
      if (count > maxCount) maxCount = count;
    }
    puritySum += maxCount;
  }

  return {
    recallAt5: evalCount > 0 ? recallSum / evalCount : 0,
    precisionAt5: evalCount > 0 ? precisionSum / evalCount : 0,
    crossLangAccuracy: crossLangTotal > 0 ? crossLangHits / crossLangTotal : 0,
    clusterPurity: validClustered > 0 ? puritySum / validClustered : 0,
  };
}
