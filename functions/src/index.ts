import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { defineSecret } from 'firebase-functions/params';
import { onRequest } from 'firebase-functions/v2/https';

const param2ApiKey = defineSecret('PARAM2_API_KEY');
const adminPasscodeSecret = defineSecret('ADMIN_PASSCODE');

const DEFAULT_API_URL =
  process.env.PARAM2_API_URL || 'https://api-3cf4b59f.bharatgen.com/v1/embeddings';
const DEFAULT_MODEL_ID =
  process.env.PARAM2_MODEL_ID || 'bharatgenai/Param2-Embedding-1.4B';

interface CorpusSample {
  id: string;
  text: string;
  language: string;
  subject: string;
  modelId: string;
  embeddingBase64: string;
}

interface CorpusPayload {
  generatedAt: string;
  modelId: string;
  apiModelAlias: string;
  embeddingDimension: number;
  samples: CorpusSample[];
  evaluation: unknown;
}

interface CachedRecord {
  key: string;
  modelId: string;
  dimensions: number;
  embeddingBase64: string;
  promptTokens: number;
}

let cachedCorpus: CorpusPayload | null = null;
const embeddingCache = new Map<string, CachedRecord>();
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function loadCorpus(): CorpusPayload {
  if (cachedCorpus) return cachedCorpus;
  const candidatePaths = [
    path.resolve(__dirname, '../data/semantic-atlas-corpus.json'),
    path.resolve(process.cwd(), 'data/semantic-atlas-corpus.json'),
  ];
  for (const p of candidatePaths) {
    if (fs.existsSync(p)) {
      cachedCorpus = JSON.parse(fs.readFileSync(p, 'utf-8')) as CorpusPayload;
      return cachedCorpus;
    }
  }
  throw new Error('Bundled semantic-atlas-corpus.json not found in Cloud Function package.');
}

function l2NormalizeAndEncode(raw: number[]): string {
  const arr = new Float32Array(raw.length);
  let sumSq = 0;
  for (let i = 0; i < raw.length; i++) {
    sumSq += raw[i] * raw[i];
  }
  const norm = Math.sqrt(sumSq) || 1;
  for (let i = 0; i < raw.length; i++) {
    arr[i] = raw[i] / norm;
  }
  return Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength).toString('base64');
}

function resolveGatewayModelName(modelId: string, apiUrl: string): string {
  if (modelId === 'bharatgenai/Param2-Embedding-1.4B' && apiUrl.includes('bharatgen.com')) {
    return 'param2-embedding';
  }
  return modelId;
}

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

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'semantic-atlas-firebase' });
});

app.get('/api/status', (_req: Request, res: Response) => {
  try {
    const corpus = loadCorpus();
    const keySet = Boolean((param2ApiKey.value() || process.env.PARAM2_API_KEY || '').trim());
    const adminSet = Boolean((adminPasscodeSecret.value() || process.env.ADMIN_PASSCODE || '').trim());
    res.json({
      apiConfigured: keySet,
      apiUrl: DEFAULT_API_URL,
      modelId: DEFAULT_MODEL_ID,
      apiModelAlias: resolveGatewayModelName(DEFAULT_MODEL_ID, DEFAULT_API_URL),
      cacheEntries: embeddingCache.size,
      corpusCount: corpus.samples.length,
      adminConfigured: adminSet,
      adminClaimed: adminSet,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Status initialization failed.',
    });
  }
});

app.get('/api/corpus', (_req: Request, res: Response) => {
  try {
    const corpus = loadCorpus();
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
    res.json(corpus);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load corpus.',
    });
  }
});

app.post('/api/embed', async (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(ip)) {
    res.status(429).json({
      error: 'Rate limit exceeded. Please wait before submitting additional embedding requests.',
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
  if (!new Set([128, 256, 512, 1024, 2048]).has(requestedDim)) {
    res.status(400).json({
      error: 'Supported Matryoshka dimensions are 128, 256, 512, 1024, or 2048.',
      code: 'INVALID_DIMENSIONS',
    });
    return;
  }

  const corpus = loadCorpus();
  const corpusExact = new Map<string, CorpusSample>();
  if (requestedDim === 2048) {
    for (const s of corpus.samples) {
      corpusExact.set(s.text.trim(), s);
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
    const hit = corpusExact.get(text);
    if (hit) {
      results[i] = {
        text,
        embeddingBase64: hit.embeddingBase64,
        dimension: 2048,
        cached: true,
        promptTokens: 0,
        modelId: hit.modelId,
      };
      continue;
    }

    const key = crypto
      .createHash('sha256')
      .update(`${DEFAULT_MODEL_ID}::${requestedDim}::${text}`)
      .digest('hex');
    const cached = embeddingCache.get(key);
    if (cached) {
      results[i] = {
        text,
        embeddingBase64: cached.embeddingBase64,
        dimension: cached.dimensions,
        cached: true,
        promptTokens: cached.promptTokens,
        modelId: cached.modelId,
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
      modelId: DEFAULT_MODEL_ID,
      apiModelAlias: resolveGatewayModelName(DEFAULT_MODEL_ID, DEFAULT_API_URL),
    });
    return;
  }

  const apiKey = (param2ApiKey.value() || process.env.PARAM2_API_KEY || '').trim();
  if (!apiKey) {
    res.status(503).json({
      error:
        'Live Param 2 embedding requires PARAM2_API_KEY to be configured in Firebase Secrets. Cached corpus exploration remains available.',
      code: 'API_NOT_CONFIGURED',
    });
    return;
  }

  try {
    const gatewayModel = resolveGatewayModelName(DEFAULT_MODEL_ID, DEFAULT_API_URL);
    const toFetch = missingIndices.map((idx) => texts[idx]);
    const t0 = Date.now();

    const upstreamRes = await fetch(DEFAULT_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: gatewayModel,
        input: toFetch,
        dimensions: requestedDim,
      }),
    });

    const latencyMs = Date.now() - t0;
    if (!upstreamRes.ok) {
      const errText = await upstreamRes.text();
      res.status(502).json({
        error: `Param 2 upstream error (${upstreamRes.status}): ${errText.slice(0, 240)}`,
        code: 'UPSTREAM_ERROR',
      });
      return;
    }

    const payload = (await upstreamRes.json()) as {
      data?: Array<{ index: number; embedding: number[] }>;
      usage?: { prompt_tokens?: number; total_tokens?: number };
    };

    if (!Array.isArray(payload.data) || payload.data.length !== toFetch.length) {
      res.status(502).json({
        error: 'Unexpected response payload from Param 2 embedding service.',
        code: 'UPSTREAM_ERROR',
      });
      return;
    }

    const sorted = [...payload.data].sort((a, b) => a.index - b.index);
    const tokensPerItem = Math.round(
      (payload.usage?.prompt_tokens ?? payload.usage?.total_tokens ?? 0) / toFetch.length,
    );

    for (let m = 0; m < missingIndices.length; m++) {
      const origIdx = missingIndices[m];
      const key = missingKeys[m];
      const b64 = l2NormalizeAndEncode(sorted[m].embedding);
      embeddingCache.set(key, {
        key,
        modelId: DEFAULT_MODEL_ID,
        dimensions: requestedDim,
        embeddingBase64: b64,
        promptTokens: tokensPerItem,
      });
      results[origIdx] = {
        text: texts[origIdx],
        embeddingBase64: b64,
        dimension: requestedDim,
        cached: false,
        promptTokens: tokensPerItem,
        modelId: DEFAULT_MODEL_ID,
      };
    }

    res.json({
      results,
      latencyMs,
      fromCache: false,
      modelId: DEFAULT_MODEL_ID,
      apiModelAlias: gatewayModel,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Upstream Param 2 failure.';
    res.status(502).json({
      error: msg.replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]'),
      code: 'UPSTREAM_ERROR',
    });
  }
});

app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API route not found.', code: 'NOT_FOUND' });
});

export const api = onRequest(
  {
    region: 'asia-south1',
    memory: '512MiB',
    timeoutSeconds: 30,
    secrets: [param2ApiKey, adminPasscodeSecret],
  },
  app,
);
