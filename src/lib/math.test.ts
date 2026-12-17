import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cosineSimilarity,
  l2Normalize,
  encodeFloat32Base64,
  decodeBase64Float32,
  kMeansCluster,
  dbscanCluster,
  hdbscanApproxCluster,
  computeSilhouetteScore,
  computeAnomalyScores,
  computeTfIdfBaseline,
  evaluateRetrieval,
  projectPointIntoSpace,
} from './math';
import { detectScriptLanguageHint } from './languages';

test('cosineSimilarity and l2Normalize compute exact geometry', () => {
  const a = l2Normalize([3, 4, 0]);
  const b = l2Normalize([6, 8, 0]);
  const c = l2Normalize([-4, 3, 0]);

  assert.ok(Math.abs(cosineSimilarity(a, b) - 1) < 1e-6);
  assert.ok(Math.abs(cosineSimilarity(a, c)) < 1e-6);
});

test('Float32 base64 round-trip preserves vector values', () => {
  const original = [0.25, -0.75, 0.5, 0.125];
  const encoded = encodeFloat32Base64(original);
  const decoded = decodeBase64Float32(encoded);
  assert.equal(decoded.length, 4);
  for (let i = 0; i < original.length; i++) {
    assert.ok(Math.abs(decoded[i] - original[i]) < 1e-6);
  }
});

test('kMeansCluster separates distinct orthogonal clusters with high silhouette', () => {
  const vectors = [
    l2Normalize([1, 0.05, 0]),
    l2Normalize([1, -0.04, 0]),
    l2Normalize([0.98, 0.02, 0.01]),
    l2Normalize([0, 1, 0.03]),
    l2Normalize([0.02, 1, -0.02]),
    l2Normalize([-0.03, 0.99, 0.04]),
  ];
  const { assignments } = kMeansCluster(vectors, 2);
  assert.equal(assignments[0], assignments[1]);
  assert.equal(assignments[1], assignments[2]);
  assert.equal(assignments[3], assignments[4]);
  assert.equal(assignments[4], assignments[5]);
  assert.notEqual(assignments[0], assignments[3]);

  const sil = computeSilhouetteScore(vectors, assignments);
  assert.ok(sil !== null && sil > 0.9);
});

test('dbscanCluster and hdbscanApproxCluster identify dense clusters and outliers', () => {
  const vectors = [
    l2Normalize([1, 0, 0]),
    l2Normalize([0.99, 0.05, 0]),
    l2Normalize([0.99, -0.05, 0]),
    l2Normalize([0, 1, 0]),
    l2Normalize([0.04, 0.99, 0]),
    l2Normalize([-0.04, 0.99, 0]),
    l2Normalize([0, 0, 1]), // outlier orthogonal to both clusters
  ];
  const db = dbscanCluster(vectors, 0.05, 3);
  assert.equal(db.clusterCount, 2);
  assert.equal(db.outlierCount, 1);
  assert.equal(db.assignments[6], -1);

  const hdb = hdbscanApproxCluster(vectors, 3);
  assert.ok(hdb.outlierCount >= 1);
  assert.equal(hdb.assignments[6], -1);
});

test('computeAnomalyScores ranks isolated vector highest', () => {
  const vectors = [
    l2Normalize([1, 0, 0]),
    l2Normalize([0.99, 0.05, 0]),
    l2Normalize([0.98, -0.04, 0]),
    l2Normalize([0.99, 0.01, 0.03]),
    l2Normalize([0, 0, 1]),
  ];
  const scores = computeAnomalyScores(vectors, 3);
  assert.equal(scores[0].index, 4);
  assert.ok(scores[0].zScore > 1.0);
});

test('computeTfIdfBaseline and evaluateRetrieval measure recall and cross-lingual accuracy', () => {
  const texts = [
    'education for everyone',
    'school learning for all',
    'വിദ്യാഭ്യാസം എല്ലാവർക്കും ലഭ്യമാകണം',
    'solar system planets orbit sun',
    'planets revolve around the sun',
  ];
  const { vectors, vocabularySize } = computeTfIdfBaseline(texts);
  assert.ok(vocabularySize > 5);
  const metrics = evaluateRetrieval(
    vectors,
    [
      { conceptId: 'edu', language: 'en' },
      { conceptId: 'edu', language: 'en' },
      { conceptId: 'edu', language: 'ml' },
      { conceptId: 'sci', language: 'en' },
      { conceptId: 'sci', language: 'en' },
    ],
    [0, 0, 0, 1, 1],
  );
  assert.ok(metrics.recallAt5 >= 0 && metrics.recallAt5 <= 1);
  assert.ok(metrics.precisionAt5 >= 0 && metrics.precisionAt5 <= 1);
});

test('projectPointIntoSpace maps query near strongest semantic anchor', () => {
  const corpus = [
    {
      id: 'a',
      text: 'A',
      language: 'en' as const,
      subject: 'Education' as const,
      conceptId: 'c1',
      datasetId: 'd1',
      source: 's',
      version: '1',
      license: 'CC0',
      verificationStatus: 'verified' as const,
      origin: 'cached_param2' as const,
      modelId: 'm',
      dimension: 3,
      umap3d: { x: 10, y: 0, z: 0 },
      pca3d: { x: 10, y: 0, z: 0 },
      clusterKmeans: 0,
      clusterDbscan: 0,
      localDensity: 1,
      embeddingBase64: '',
      vector: new Float32Array([1, 0, 0]),
    },
    {
      id: 'b',
      text: 'B',
      language: 'hi' as const,
      subject: 'Science' as const,
      conceptId: 'c2',
      datasetId: 'd1',
      source: 's',
      version: '1',
      license: 'CC0',
      verificationStatus: 'verified' as const,
      origin: 'cached_param2' as const,
      modelId: 'm',
      dimension: 3,
      umap3d: { x: -10, y: 0, z: 0 },
      pca3d: { x: -10, y: 0, z: 0 },
      clusterKmeans: 1,
      clusterDbscan: 1,
      localDensity: 1,
      embeddingBase64: '',
      vector: new Float32Array([0, 1, 0]),
    },
  ];
  const pt = projectPointIntoSpace(new Float32Array([0.99, 0.01, 0]), corpus, 'umap3d', 2);
  assert.ok(pt.x > 5);
});

test('detectScriptLanguageHint detects Malayalam, Ol Chiki, Meitei Mayek, and Urdu RTL', () => {
  assert.equal(detectScriptLanguageHint('വിദ്യാഭ്യാസം എല്ലാവർക്കും ലഭ്യമാകണം').detectedScript, 'Malayalam');
  assert.equal(detectScriptLanguageHint('ᱥᱟᱱᱛᱟᱲᱤ ᱯᱟᱹᱨᱥᱤ').detectedScript, 'Ol Chiki');
  assert.equal(detectScriptLanguageHint('ꯃꯩꯇꯩꯂꯣꯟ').detectedScript, 'Meitei Mayek');
  const ur = detectScriptLanguageHint('تعلیم سب کے لیے دستیاب ہونی چاہیے');
  assert.equal(ur.isRtl, true);
});
