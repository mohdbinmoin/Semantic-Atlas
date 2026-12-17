import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type { CorpusPayload, CorpusSample, ScheduledLanguageId, SubjectDomain } from './src/types/atlas.ts';
import { encodeFloat32Base64, l2Normalize } from './src/lib/math.ts';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const CORPUS_PATH = path.join(DATA_DIR, 'semantic-atlas-corpus.json');
const CACHE_PATH = path.join(DATA_DIR, 'embedding-cache.json');

interface CachedEmbeddingRecord {
  key: string;
  modelId: string;
  dimensions: number;
  embeddingBase64: string;
  promptTokens: number;
  createdAt: string;
}

// ============================================================================
// Runtime Config & Security State (In-Memory, Server-Only)
// ============================================================================
let runtimeApiUrl =
  process.env.PARAM2_API_URL || 'https://api-3cf4b59f.bharatgen.com/v1/embeddings';
let runtimeModelId =
  process.env.PARAM2_MODEL_ID || 'bharatgenai/Param2-Embedding-1.4B';

const adminSessions = new Map<string, { createdAt: number }>();
let claimedAdminHash: { salt: string; hash: string } | null = null;

function hashPasscode(passcode: string, salt?: string): { salt: string; hash: string } {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const h = crypto.scryptSync(passcode, s, 64).toString('hex');
  return { salt: s, hash: h };
}

function verifyPasscode(passcode: string, record: { salt: string; hash: string }): boolean {
  const derived = crypto.scryptSync(passcode, record.salt, 64);
  const expected = Buffer.from(record.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function isAdminAuthorized(req: Request): boolean {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return false;
  const token = auth.slice(7).trim();
  const session = adminSessions.get(token);
  if (!session) return false;
  if (Date.now() - session.createdAt > 1000 * 60 * 60 * 4) {
    adminSessions.delete(token);
    return false;
  }
  return true;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!isAdminAuthorized(req)) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  next();
}

// ============================================================================
// Corpus & Persistent Embedding Cache
// ============================================================================
let corpusData: CorpusPayload | null = null;

function loadCorpus(): CorpusPayload {
  if (corpusData) return corpusData;
  if (!fs.existsSync(CORPUS_PATH)) {
    throw new Error(`Precomputed corpus not found at ${CORPUS_PATH}`);
  }
  const raw = fs.readFileSync(CORPUS_PATH, 'utf-8');
  corpusData = JSON.parse(raw) as CorpusPayload;
  return corpusData;
}

const embeddingCache = new Map<string, CachedEmbeddingRecord>();
const inFlightRequests = new Map<string, Promise<CachedEmbeddingRecord>>();

function loadCache() {
  try {
    if (fs.existsSync(CACHE_PATH)) {
      const raw = fs.readFileSync(CACHE_PATH, 'utf-8');
      const items = JSON.parse(raw) as CachedEmbeddingRecord[];
      for (const item of items) {
        embeddingCache.set(item.key, item);
      }
    }
  } catch {
    // Ignore corrupt cache file and rebuild cleanly
  }
}

function persistCache() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const records = Array.from(embeddingCache.values()).slice(-500);
    fs.writeFileSync(CACHE_PATH, JSON.stringify(records), 'utf-8');
  } catch {
    // Non-fatal in read-only environments
  }
}

function cacheKeyFor(text: string, modelId: string, dimensions: number): string {
  return crypto
    .createHash('sha256')
    .update(`${modelId}::${dimensions}::${text}`)
    .digest('hex');
}

function resolveGatewayModelName(configuredModelId: string, apiUrl: string): string {
  // BharatGen's OpenAI-compatible gateway registers the Param2 1.4B model under 'param2-embedding'
  if (
    configuredModelId === 'bharatgenai/Param2-Embedding-1.4B' &&
    apiUrl.includes('bharatgen.com')
  ) {
    return 'param2-embedding';
  }
  return configuredModelId;
}

function isAllowedUpstreamUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function callParam2Upstream(
  texts: string[],
  dimensions: number,
  apiKey: string,
): Promise<{
  vectors: Float32Array[];
  promptTokens: number;
  latencyMs: number;
  gatewayModel: string;
}> {
  const gatewayModel = resolveGatewayModelName(runtimeModelId, runtimeApiUrl);
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const t0 = performance.now();
    try {
      const response = await fetch(runtimeApiUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: gatewayModel,
          input: texts,
          dimensions,
        }),
        signal: controller.signal,
      });
      const latencyMs = Math.round(performance.now() - t0);
      clearTimeout(timeout);

      if (response.status === 429 || response.status >= 500) {
        const errBody = await response.text();
        lastError = new Error(`Param 2 API transient error (${response.status}): ${errBody}`);
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
        continue;
      }

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`Param 2 API rejected request (${response.status}): ${errBody}`);
      }

      const json = (await response.json()) as {
        data?: Array<{ index: number; embedding: number[] }>;
        usage?: { prompt_tokens?: number; total_tokens?: number };
      };

      if (!Array.isArray(json.data) || json.data.length !== texts.length) {
        throw new Error('Unexpected response format from Param 2 embedding endpoint.');
      }

      const sorted = [...json.data].sort((a, b) => a.index - b.index);
      const vectors = sorted.map((d) => l2Normalize(d.embedding));
      return {
        vectors,
        promptTokens: json.usage?.prompt_tokens ?? json.usage?.total_tokens ?? 0,
        latencyMs,
        gatewayModel,
      };
    } catch (err) {
      clearTimeout(timeout);
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
      }
    }
  }

  throw lastError ?? new Error('Failed to reach Param 2 embedding service.');
}

// Simple per-IP abuse protection rate limiter (generous for public exploration)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (bucket.count >= 60) return false;
  bucket.count++;
  return true;
}

// ============================================================================
// Express App Setup
// ============================================================================
async function startServer() {
  loadCache();
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'semantic-atlas' });
  });

  app.get('/api/status', (_req, res) => {
    const corpus = loadCorpus();
    const envAdminSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim());
    res.json({
      apiConfigured: Boolean(process.env.PARAM2_API_KEY && process.env.PARAM2_API_KEY.trim()),
      apiUrl: runtimeApiUrl,
      modelId: runtimeModelId,
      apiModelAlias: resolveGatewayModelName(runtimeModelId, runtimeApiUrl),
      cacheEntries: embeddingCache.size,
      corpusCount: corpus.samples.length,
      adminConfigured: envAdminSet || claimedAdminHash !== null,
      adminClaimed: envAdminSet || claimedAdminHash !== null,
    });
  });

  app.get('/api/corpus', (_req, res) => {
    try {
      const corpus = loadCorpus();
      res.json(corpus);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load precomputed corpus.',
      });
    }
  });

  app.post('/api/embed', async (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({
        error: 'Rate limit exceeded. Please wait a moment before sending more embedding requests.',
        code: 'RATE_LIMITED',
      });
      return;
    }

    const body = req.body as { texts?: unknown; dimensions?: unknown };
    if (!Array.isArray(body?.texts) || body.texts.length === 0 || body.texts.length > 24) {
      res.status(400).json({
        error: 'Request must include a "texts" array containing between 1 and 24 strings.',
        code: 'INVALID_INPUT',
      });
      return;
    }

    const texts: string[] = [];
    for (const t of body.texts) {
      if (typeof t !== 'string' || t.trim().length === 0 || t.length > 2000) {
        res.status(400).json({
          error: 'Each text must be a non-empty string up to 2000 characters.',
          code: 'INVALID_TEXT',
        });
        return;
      }
      texts.push(t.trim());
    }

    const requestedDim = typeof body.dimensions === 'number' ? body.dimensions : 2048;
    const allowedDims = new Set([128, 256, 512, 1024, 2048]);
    if (!allowedDims.has(requestedDim)) {
      res.status(400).json({
        error: 'Supported Matryoshka dimensions are 128, 256, 512, 1024, or 2048.',
        code: 'INVALID_DIMENSIONS',
      });
      return;
    }

    // Check precomputed corpus + persistent cache first!
    const corpus = loadCorpus();
    const corpusExactMap = new Map<string, CorpusSample>();
    if (requestedDim === 2048) {
      for (const s of corpus.samples) {
        corpusExactMap.set(s.text.trim(), s);
      }
    }

    const results: Array<{
      text: string;
      embeddingBase64: string;
      dimension: number;
      cached: boolean;
      promptTokens: number;
      modelId: string;
    } | null> = new Array(texts.length).fill(null);

    const missingIndices: number[] = [];
    const missingKeys: string[] = [];

    for (let i = 0; i < texts.length; i++) {
      const text = texts[i];
      const corpusHit = corpusExactMap.get(text);
      if (corpusHit) {
        results[i] = {
          text,
          embeddingBase64: corpusHit.embeddingBase64,
          dimension: 2048,
          cached: true,
          promptTokens: 0,
          modelId: corpusHit.modelId,
        };
        continue;
      }

      const key = cacheKeyFor(text, runtimeModelId, requestedDim);
      const cacheHit = embeddingCache.get(key);
      if (cacheHit) {
        results[i] = {
          text,
          embeddingBase64: cacheHit.embeddingBase64,
          dimension: cacheHit.dimensions,
          cached: true,
          promptTokens: cacheHit.promptTokens,
          modelId: cacheHit.modelId,
        };
        continue;
      }

      missingIndices.push(i);
      missingKeys.push(key);
    }

    if (missingIndices.length === 0) {
      res.json({
        results,
        latencyMs: 1,
        fromCache: true,
        modelId: runtimeModelId,
        apiModelAlias: resolveGatewayModelName(runtimeModelId, runtimeApiUrl),
      });
      return;
    }

    const apiKey = process.env.PARAM2_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'Live Param 2 embedding requires PARAM2_API_KEY to be configured on the server. Cached corpus exploration remains fully functional.',
        code: 'API_NOT_CONFIGURED',
      });
      return;
    }

    try {
      // Deduplicate concurrent identical single-item calls or batch missing texts
      const toFetchTexts = missingIndices.map((idx) => texts[idx]);
      const upstream = await callParam2Upstream(toFetchTexts, requestedDim, apiKey);

      for (let m = 0; m < missingIndices.length; m++) {
        const origIdx = missingIndices[m];
        const key = missingKeys[m];
        const b64 = encodeFloat32Base64(upstream.vectors[m]);
        const record: CachedEmbeddingRecord = {
          key,
          modelId: runtimeModelId,
          dimensions: requestedDim,
          embeddingBase64: b64,
          promptTokens: Math.round(upstream.promptTokens / missingIndices.length),
          createdAt: new Date().toISOString(),
        };
        embeddingCache.set(key, record);
        results[origIdx] = {
          text: texts[origIdx],
          embeddingBase64: b64,
          dimension: requestedDim,
          cached: false,
          promptTokens: record.promptTokens,
          modelId: runtimeModelId,
        };
      }
      persistCache();

      res.json({
        results,
        latencyMs: upstream.latencyMs,
        fromCache: false,
        modelId: runtimeModelId,
        apiModelAlias: upstream.gatewayModel,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upstream Param 2 embedding failure.';
      const safeMsg = msg.replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]');
      res.status(502).json({
        error: safeMsg,
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  // ==========================================================================
  // Admin Auth & Operations (Protected)
  // ==========================================================================
  app.post('/api/admin/claim', (req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(403).json({ error: 'Admin passcode is already managed via environment secrets.' });
      return;
    }
    if (claimedAdminHash !== null) {
      res.status(409).json({ error: 'Admin passcode has already been claimed on this instance.' });
      return;
    }
    const { passcode } = req.body as { passcode?: unknown };
    if (typeof passcode !== 'string' || passcode.trim().length < 6) {
      res.status(400).json({ error: 'Passcode must be at least 6 characters.' });
      return;
    }
    claimedAdminHash = hashPasscode(passcode.trim());
    const token = crypto.randomBytes(32).toString('hex');
    adminSessions.set(token, { createdAt: Date.now() });
    res.json({ token, claimed: true });
  });

  app.post('/api/admin/login', (req, res) => {
    const { passcode } = req.body as { passcode?: unknown };
    if (typeof passcode !== 'string' || passcode.length === 0) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPasscode);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Invalid admin passcode.' });
        return;
      }
    } else if (claimedAdminHash) {
      if (!verifyPasscode(passcode, claimedAdminHash)) {
        res.status(401).json({ error: 'Invalid admin passcode.' });
        return;
      }
    } else {
      res.status(400).json({ error: 'No admin passcode configured yet. Claim one first.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    adminSessions.set(token, { createdAt: Date.now() });
    res.json({ token });
  });

  app.post('/api/admin/config', requireAdmin, (req, res) => {
    const { apiUrl, modelId } = req.body as { apiUrl?: unknown; modelId?: unknown };
    if (typeof apiUrl === 'string' && apiUrl.trim()) {
      if (!isAllowedUpstreamUrl(apiUrl.trim())) {
        res.status(400).json({ error: 'Invalid or disallowed upstream URL.' });
        return;
      }
      runtimeApiUrl = apiUrl.trim();
    }
    if (typeof modelId === 'string' && modelId.trim()) {
      runtimeModelId = modelId.trim();
    }
    res.json({
      apiUrl: runtimeApiUrl,
      modelId: runtimeModelId,
      apiModelAlias: resolveGatewayModelName(runtimeModelId, runtimeApiUrl),
    });
  });

  app.post('/api/admin/clear-cache', requireAdmin, (_req, res) => {
    embeddingCache.clear();
    if (fs.existsSync(CACHE_PATH)) {
      fs.unlinkSync(CACHE_PATH);
    }
    res.json({ cleared: true, cacheEntries: 0 });
  });

  app.post('/api/admin/import', requireAdmin, async (req, res) => {
    const apiKey = process.env.PARAM2_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'PARAM2_API_KEY is required on the server to embed bulk-imported samples.',
      });
      return;
    }
    const { items } = req.body as {
      items?: Array<{ text: string; language: ScheduledLanguageId; subject: SubjectDomain }>;
    };
    if (!Array.isArray(items) || items.length === 0 || items.length > 20) {
      res.status(400).json({ error: 'Provide between 1 and 20 valid items to import.' });
      return;
    }

    try {
      const validItems = items.filter(
        (it) => typeof it.text === 'string' && it.text.trim().length > 0 && it.text.length <= 1000,
      );
      if (validItems.length === 0) {
        res.status(400).json({ error: 'No valid text entries found.' });
        return;
      }
      const upstream = await callParam2Upstream(
        validItems.map((it) => it.text.trim()),
        2048,
        apiKey,
      );
      const corpus = loadCorpus();
      const imported: CorpusSample[] = validItems.map((it, idx) => ({
        id: `import-${Date.now()}-${idx}`,
        text: it.text.trim(),
        language: it.language || 'en',
        subject: it.subject || 'Everyday communication',
        conceptId: `imported_${Date.now()}`,
        datasetId: 'admin-bulk-import',
        source: 'Admin Bulk Import',
        version: '1.0.0',
        license: 'User Supplied',
        verificationStatus: 'curated_demo',
        origin: 'live_param2_api',
        modelId: runtimeModelId,
        dimension: 2048,
        umap3d: { x: 0, y: 0, z: 0 },
        pca3d: { x: 0, y: 0, z: 0 },
        clusterKmeans: 0,
        clusterDbscan: -1,
        localDensity: 0.5,
        embeddingBase64: encodeFloat32Base64(upstream.vectors[idx]),
        projectionMethod: 'local_knn_approximation',
      }));
      corpus.samples.push(...imported);
      res.json({ importedCount: imported.length, samples: imported });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Bulk import embedding failed.',
      });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.', code: 'NOT_FOUND' });
  });

  // ==========================================================================
  // Vite Middleware (Dev) or Static Dist (Prod)
  // ==========================================================================
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '1d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Semantic Atlas server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
