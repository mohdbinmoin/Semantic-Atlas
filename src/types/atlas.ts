export type ScheduledLanguageId =
  | 'as' // Assamese
  | 'bn' // Bengali
  | 'brx' // Bodo
  | 'doi' // Dogri
  | 'gu' // Gujarati
  | 'hi' // Hindi
  | 'kn' // Kannada
  | 'ks' // Kashmiri
  | 'kok' // Konkani
  | 'mai' // Maithili
  | 'ml' // Malayalam
  | 'mni' // Manipuri (Meitei)
  | 'mr' // Marathi
  | 'ne' // Nepali
  | 'or' // Odia
  | 'pa' // Punjabi
  | 'sa' // Sanskrit
  | 'sat' // Santali
  | 'sd' // Sindhi
  | 'ta' // Tamil
  | 'te' // Telugu
  | 'ur' // Urdu
  | 'en'; // English (cross-lingual reference anchor)

export type LanguageCoverageStatus =
  | 'verified_parallel'
  | 'curated_reference'
  | 'awaiting_validation';

export interface LanguageMetadata {
  id: ScheduledLanguageId;
  scheduledIndex: number | null; // 1..22 for Eighth Schedule, null for English reference
  name: string;
  nativeName: string;
  script: string;
  iso639_3: string;
  family: 'Indo-Aryan' | 'Dravidian' | 'Sino-Tibetan' | 'Austroasiatic' | 'Germanic';
  rtl: boolean;
  color: string;
  coverageStatus: LanguageCoverageStatus;
  coverageNote: string;
}

export type SubjectDomain =
  | 'Education'
  | 'Science'
  | 'Culture'
  | 'Geography'
  | 'History'
  | 'Technology'
  | 'Agriculture'
  | 'Literature'
  | 'Everyday communication'
  | 'Environment';

export type VerificationStatus = 'verified' | 'curated_demo' | 'awaiting_validation';

export type DataOrigin = 'cached_param2' | 'live_param2_api';

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface CorpusSample {
  id: string;
  text: string;
  language: ScheduledLanguageId;
  subject: SubjectDomain;
  conceptId: string; // Shared concept group ID for parallel / topic alignment evaluation
  datasetId: string;
  source: string;
  version: string;
  license: string;
  verificationStatus: VerificationStatus;
  origin: DataOrigin;
  modelId: string;
  dimension: number;
  umap3d: Point3D;
  pca3d: Point3D;
  clusterKmeans: number;
  clusterDbscan: number;
  localDensity: number; // 0..1 normalized inverse mean distance to k=5 nearest neighbours
  embeddingBase64: string; // Float32Array base64-encoded 2048-d L2-normalized Param 2 vector
  isLiveUserThought?: boolean;
  projectionMethod?: 'umap_precomputed' | 'pca_precomputed' | 'local_knn_approximation';
}

export interface HydratedCorpusSample extends CorpusSample {
  vector: Float32Array;
}

export interface MatryoshkaDimensionReport {
  dimension: number;
  bytesPerVector: number;
  mbPerMillionVectors: number;
  recallAt5: number;
  precisionAt5: number;
  crossLangAccuracy: number;
  similarityPreservationPearson: number;
  meanAbsSimError: number;
  avgApiLatencyMs: number;
  sourceNote: string;
}

export interface EvaluationSummary {
  sampleCount: number;
  verifiedSampleCount: number;
  scheduledLanguagesCount: number;
  param2Full: {
    dimension: number;
    recallAt5: number;
    precisionAt5: number;
    crossLangAccuracy: number;
    silhouetteScore: number;
    clusterPurity: number;
  };
  tfidfBaseline: {
    vocabularySize: number;
    recallAt5: number;
    precisionAt5: number;
    crossLangAccuracy: number;
    silhouetteScore: number;
    clusterPurity: number;
  };
  matryoshkaReports: MatryoshkaDimensionReport[];
  datasetProvenance: Array<{
    datasetId: string;
    name: string;
    source: string;
    version: string;
    license: string;
    sampleCount: number;
    notes: string;
  }>;
}

export interface CorpusPayload {
  generatedAt: string;
  modelId: string;
  apiModelAlias: string;
  embeddingDimension: number;
  pcaExplainedVariance: [number, number, number];
  samples: CorpusSample[];
  evaluation: EvaluationSummary;
}

export interface ApiStatusResponse {
  apiConfigured: boolean;
  apiUrl: string;
  modelId: string;
  apiModelAlias: string;
  cacheEntries: number;
  corpusCount: number;
  adminConfigured: boolean;
  adminClaimed: boolean;
}

export type AppSection =
  | 'universe'
  | 'bridge'
  | 'experiments'
  | 'clusters'
  | 'dataset'
  | 'about';

export type ProjectionMode = 'umap3d' | 'pca3d';
export type PointSizeMode = 'density' | 'uniform' | 'centrality';
