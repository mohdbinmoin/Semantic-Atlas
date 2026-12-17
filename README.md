# Semantic Atlas — The Universe of Indian Meaning

> **22 languages. Countless meanings. One semantic universe.**

**Semantic Atlas** is an interactive 3D scientific observatory and experimentation platform engineered around **BharatGen Param 2 Embedding** (`bharatgenai/Param2-Embedding-1.4B`, gateway alias `param2-embedding`) for the BharatGen Embeddathon. It transforms multilingual text across India's 22 constitutionally scheduled languages and English into a navigable Three.js semantic manifold derived directly from real embedding geometry.

---

## 1. Core Scientific Principles & Single AI Model Compliance

Semantic Atlas enforces strict architectural and scientific transparency:

- **Single AI Model Policy**: **BharatGen Param 2 Embedding** (`bharatgenai/Param2-Embedding-1.4B`) is the **only** AI model used anywhere in the application or offline corpus pipeline. Zero LLMs, generative AI APIs, external embedding models, AI rerankers, or AI translation services are used.
- **No Fabricated Coordinates or Metrics**: Every 3D position, similarity score, cluster assignment, anomaly Z-score, and baseline comparison is computed mathematically from Param 2 vectors stored in `data/semantic-atlas-corpus.json` or fetched live through the server-side proxy.
- **Semantic Alignment ≠ Literal Translation**: High cosine similarity demonstrates conceptual and topical alignment inside Param 2's shared 2048-dimensional space, never word-for-word syntactic translation.

---

## 2. Documented Param 2 Model Calls

Every invocation of BharatGen Param 2 Embedding occurs exclusively on the server side or offline via the OpenAI-compatible embeddings endpoint (`POST https://api-3cf4b59f.bharatgen.com/v1/embeddings` with `Authorization: Bearer $PARAM2_API_KEY`, `model: "param2-embedding"`, `input`, and `dimensions`):

1. **Offline Corpus & Matryoshka Evaluation Sweep** (`scripts/build-corpus.ts`)
   - Invokes Param 2 across all 123 curated multilingual samples at native **2048-d** and Matryoshka **1024-d, 512-d, 256-d, 128-d** dimensions, L2-normalizes each vector, computes 3D projections and evaluation metrics, and saves `data/semantic-atlas-corpus.json`.
2. **Live Thought & Bridge Embedding Proxy** (`POST /api/embed` in `server.ts` & `functions/src/index.ts`)
   - Powers live unseen text exploration in the **3D Universe Probe Thought** input, **Language Bridge Observatory**, **Experiment Lab Thought Probe**, and **Pairwise Similarity Matrix**.
   - Checks the precomputed 2048-d corpus and SHA-256 server cache first; calls the Param 2 API only for unseen texts with input validation (1–24 strings, max 2,000 chars each, valid dimensions `{128, 256, 512, 1024, 2048}`) and per-IP rate limiting (60 req/min).
   - If `PARAM2_API_KEY` is not configured, `/api/embed` returns HTTP `503` with clear setup guidance while all cached exploration continues working without interruption.
3. **Admin Bulk Import Endpoint** (`POST /api/admin/import` in `server.ts`)
   - Protected by `scrypt`-verified session tokens (`ADMIN_PASSCODE`); embeds up to 20 newly submitted multilingual sentences at 2048-d via Param 2 and projects them into the active observatory via k-NN barycentric placement.

---

## 3. Conventional Mathematical & Algorithmic Pipeline

All post-embedding computations are strictly deterministic non-AI mathematics implemented in `src/lib/math.ts` and `scripts/build-corpus.ts`:

- **Vector Normalization & Distance**: Float32 base64 decoding, L2 normalization, exact Cosine Similarity ($u \cdot v$), and Euclidean distance ($\|u - v\|_2$).
- **Manifold Projection**:
  - **UMAP (3D)** via `umap-js` (`nComponents: 3`, `nNeighbors: 10`, `minDist: 0.75`, deterministic seeded PRNG, followed by radial scaling and overlap relaxation).
  - **Dual Gram PCA (3D)** computed from the exact symmetric $N \times N$ Gram matrix eigendecomposition of 2048-d vectors (top 3 components explain **17.0%**, **14.3%**, **10.7%** of variance).
  - **Live Thought Placement**: Top-$k$ ($k=6$) cosine-weighted barycentric projection placing newly embedded sentences beside their nearest semantic anchors.
- **Clustering & Outlier Detection**:
  - **K-means++**, **DBSCAN** ($\varepsilon_{\cos}$ density radius), and **HDBSCAN-style core-distance density clustering** with exact Silhouette Score evaluation.
  - **Statistical Outlier Scoring**: Mean $k=5$ cosine distance $Z$-score identifying isolated domain concepts or sparse-script points.
- **Classical Baseline**: Word + character 3-gram **TF-IDF** sparse vectorization (`5,324` vocabulary features) evaluated on the identical 123-sample corpus for honest baseline comparison.

---

## 4. India's 22 Scheduled Languages + English Reference

Semantic Atlas includes full Unicode rendering (with RTL Perso-Arabic layout, Noto Indic font stack, and conventional Unicode block script detection in `src/lib/languages.ts`) across all **22 Eighth Schedule languages** plus **English** (`123` samples total):

### Honestly Differentiated Coverage Status

| # | Language | Native Name | Script | ISO 639-3 | Family | Samples | Benchmark Status |
|---:|---|---|---|---|---|---:|---|
| 1 | Assamese | অসমীয়া | Bengali-Assamese | `asm` | Indo-Aryan | 4 | **Verified Parallel** |
| 2 | Bengali | বাংলা | Bengali | `ben` | Indo-Aryan | 7 | **Verified Parallel** |
| 3 | Bodo | बड़ो | Devanagari | `brx` | Sino-Tibetan | 2 | **Awaiting Validation** |
| 4 | Dogri | डोगरी | Devanagari | `doi` | Indo-Aryan | 2 | **Awaiting Validation** |
| 5 | Gujarati | ગુજરાતી | Gujarati | `guj` | Indo-Aryan | 7 | **Verified Parallel** |
| 6 | Hindi | हिन्दी | Devanagari | `hin` | Indo-Aryan | 12 | **Verified Parallel** |
| 7 | Kannada | ಕನ್ನಡ | Kannada | `kan` | Dravidian | 6 | **Verified Parallel** |
| 8 | Kashmiri | कॉशुर / کٲشُر | Perso-Arabic (RTL) | `kas` | Indo-Aryan | 2 | **Awaiting Validation** |
| 9 | Konkani | कोंकणी | Devanagari | `kok` | Indo-Aryan | 3 | **Awaiting Validation** |
| 10 | Maithili | मैथिली | Devanagari | `mai` | Indo-Aryan | 2 | **Awaiting Validation** |
| 11 | Malayalam | മലയാളം | Malayalam | `mal` | Dravidian | 8 | **Verified Parallel** |
| 12 | Manipuri (Meitei) | ꯃꯩꯇꯩꯂꯣꯟ | Meitei Mayek | `mni` | Sino-Tibetan | 3 | **Awaiting Validation** |
| 13 | Marathi | मराठी | Devanagari | `mar` | Indo-Aryan | 7 | **Verified Parallel** |
| 14 | Nepali | नेपाली | Devanagari | `nep` | Indo-Aryan | 3 | **Curated Reference** (1 verified, 2 demo) |
| 15 | Odia | ଓଡ଼ିଆ | Odia | `ory` | Indo-Aryan | 5 | **Verified Parallel** |
| 16 | Punjabi | ਪੰਜਾਬੀ | Gurmukhi | `pan` | Indo-Aryan | 5 | **Verified Parallel** |
| 17 | Sanskrit | संस्कृतम् | Devanagari | `san` | Indo-Aryan | 4 | **Curated Reference** (4 demo) |
| 18 | Santali | ᱥᱟᱱᱛᱟᱲᱤ | Ol Chiki | `sat` | Austroasiatic | 3 | **Awaiting Validation** |
| 19 | Sindhi | سنڌي | Perso-Arabic (RTL) | `snd` | Indo-Aryan | 2 | **Awaiting Validation** |
| 20 | Tamil | தமிழ் | Tamil | `tam` | Dravidian | 8 | **Verified Parallel** |
| 21 | Telugu | తెలుగు | Telugu | `tel` | Dravidian | 7 | **Verified Parallel** |
| 22 | Urdu | اردو | Perso-Arabic (RTL) | `urd` | Indo-Aryan | 6 | **Verified Parallel** |
| — | English (Bridge) | English | Latin | `eng` | Germanic | 15 | **Verified Parallel** |

- **Tested & Verified**: 12 Scheduled Indian Languages + English (`98` human-verified parallel/domain samples).
- **Curated Reference**: Nepali (`3` samples) and Sanskrit (`4` samples).
- **Awaiting Native Validation**: 8 lower-resource Scheduled Languages (`brx`, `doi`, `ks`, `kok`, `mai`, `mni`, `sat`, `sd` — `19` curated samples) are embedded via Param 2 and explicitly labeled *Awaiting Validation* until native-speaker benchmark reviews are completed.

---

## 5. Measured Evaluation Benchmarks (`data/semantic-atlas-corpus.json`)

All figures below were measured deterministically on the 123-sample, 10-concept multilingual corpus:

### Param 2 (2048-d) vs TF-IDF Baseline (5,324 Word + Char-3-Gram Features)

| Metric | Param 2 (`2048-d`) | TF-IDF Baseline | Relative Advantage |
|---|---:|---:|---|
| **Recall@5** | **99.49%** | 17.34% | +82.15 pp cross-script concept retrieval |
| **Precision@5** | **93.05%** | 17.12% | +75.93 pp top-5 semantic purity |
| **Cross-Language Accuracy (Top-1)** | **100.00%** | 37.29% | Perfect top-1 cross-script match across corpus |
| **Silhouette Score ($K=10$)** | **0.5553** | 0.0274 | ~20.3× stronger cluster separation |
| **Cluster Purity ($K=10$)** | **72.36%** | 18.70% | Unsupervised K-means alignment with meaning topics |

### Matryoshka Representation Learning (MRL) Dimension Sweep

Measured directly via the BharatGen Param 2 API `dimensions` parameter:

| Dimension | Bytes / Vector | Storage / 1M Vecs | Recall@5 | Precision@5 | Cross-Lang Acc | Pearson $r$ vs 2048-d | Mean $\|\Delta\cos\|$ | Avg API Latency |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **2048-d** | 8,192 B | 7,812.5 MB | 99.49% | 93.05% | 100.00% | 1.0000 | 0.0000 | 1,147 ms |
| **1024-d** | 4,096 B | 3,906.3 MB | 99.49% | 93.05% | 100.00% | 0.9928 | 0.0127 | 525 ms |
| **512-d** | 2,048 B | 1,953.1 MB | 99.49% | 93.05% | 100.00% | 0.9838 | 0.0208 | 416 ms |
| **256-d** | 1,024 B | 976.6 MB | 99.66% | 93.22% | 100.00% | 0.9665 | 0.0265 | 303 ms |
| **128-d** | 512 B | 488.3 MB | 99.66% | 93.22% | 100.00% | 0.9016 | 0.0462 | 224 ms |

At **128-d**, storage shrinks **16×** (`7.81 GB` → `488.3 MB` per 1M Float32 vectors) and API latency drops **5.1×** while preserving **99.66% Recall@5** and **100% Cross-Language Accuracy** on this corpus.

---

## 6. Dataset Provenance & Licensing

| Dataset ID | Source | Version | License | Samples | Notes |
|---|---|---|---|---:|---|
| `indic-parallel-core` | UDHR Art. 26 / Curated Parallel Core | 1.0.0 | CC-BY-4.0 | 18 | Human-verified cross-script anchors |
| `scheduled-22-extension` | Curated Scheduled Language Extension | 1.0.0 | CC-BY-4.0 | 19 | Includes 8 languages marked Awaiting Validation |
| `udhr-public-domain` | UDHR Article 1 (UN Public Domain) | 1948 | Public Domain | 12 | Human-verified parallel samples |
| `indic-science-bench` | FLORES-style Scientific Benchmark | 1.0.0 | CC-BY-4.0 | 17 | Solar energy, DNA, astronomy |
| `indic-agri-corpus` | Curated Agricultural Corpus | 1.0.0 | CC-BY-4.0 | 12 | Monsoon rainfall, millet & rice agronomy |
| `indic-tech-corpus` | Curated Digital Public Infrastructure Corpus | 1.0.0 | CC-BY-4.0 | 12 | Native-script DPI access & computing |
| `indic-geography-corpus` | Curated Geography Reference | 1.0.0 | CC-BY-4.0 | 5 | Himalayan glacial rivers & geography |
| `indic-history-corpus` | Curated Historical Reference | 1.0.0 | CC-BY-4.0 | 9 | Nalanda, Takshashila, classical scholarship |
| `indic-culture-corpus` | Curated Cultural Heritage Corpus | 1.0.0 | CC-BY-4.0 | 5 | Classical ragas & performing arts |
| `indic-env-corpus` | Curated Ecology Corpus | 1.0.0 | CC-BY-4.0 | 6 | Biodiversity & watershed stewardship |
| `indic-everyday-corpus` | Curated Everyday Dialogue | 1.0.0 | CC-BY-4.0 | 8 | Civic & everyday expressions |

---

## 7. Interactive Observatory Modules

1. **3D Semantic Universe (`Three.js` / WebGL)**: Orbit, zoom, inspect individual stars, switch between UMAP 3D & PCA 3D manifolds, toggle nearest-neighbour constellation filaments & Indic script labels, filter via the 22-Language Matrix Picker, jump directly to domain constellations, and project live sentences inline via *Probe Thought*.
2. **Language Bridge Observatory**: Select any source language + sentence and compute cross-script semantic alignment arcs across all 22 scheduled languages with calibrated Precision Steppers (`Cosine Threshold` and `Top-K`) and direct 3D bridge visualization.
3. **Experiment Lab**:
   - **Thought Probe**: Compute live 2048-d vectors, view L2 norm and 64-d activation signature, and inspect nearest multilingual neighbours.
   - **Similarity Matrix**: Compute an interactive $N \times N$ pairwise cosine heatmap across up to 8 Indic/English sentences.
   - **Matryoshka Lab**: Inspect 2048-d → 128-d fidelity, memory footprint, and Pearson $r$ trade-offs.
   - **Neighbours & Outliers**: Rank exact $k$-NN distances and surface sparse-region statistical anomalies ($Z$-score).
4. **Cluster Explorer**: Run interactive K-means++, DBSCAN, and HDBSCAN-style density clustering on the 2048-d embeddings with real-time Silhouette scoring.
5. **Data & Param 2 Model**: Explore 22-language coverage verification status, TF-IDF vs Param 2 benchmarks, provenance licenses, and the full Param 2 model architecture specification.

---

## 8. Environment Variables & Secrets

All API credentials live strictly server-side (`process.env` locally, Cloud Secret Manager on Firebase) and are **never** exposed to browser bundles:

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `PARAM2_API_KEY` | For unseen live texts | `""` | Server-side Bearer token for BharatGen Param 2 API |
| `PARAM2_API_URL` | No | `https://api-3cf4b59f.bharatgen.com/v1/embeddings` | Configurable Param 2 OpenAI-compatible embeddings endpoint |
| `PARAM2_MODEL_ID` | No | `bharatgenai/Param2-Embedding-1.4B` | Configurable model identifier |
| `ADMIN_PASSCODE` | No | Session-claimable | Server admin passcode protecting `/api/admin/*` |
| `PORT` | No | `3000` | Express server port |

---

## 9. Local Installation, Testing & Verification

**Prerequisites**: Node.js `>= 22.0.0`, `npm`.

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (optional for cached exploration; required for live unseen texts)
cp .env.example .env
# Edit .env and set PARAM2_API_KEY="..."

# 3. Run unit tests (cosine math, clustering, TF-IDF, projection, Unicode script detection)
npx --yes tsx --test src/lib/math.test.ts

# 4. Type-check and build production bundle
npm run lint
npm run build

# 5. Start full-stack server on http://localhost:3000
npm run dev
# Or run production server:
NODE_ENV=production npm start
```

---

## 10. Regenerating Precomputed Corpus Embeddings

To rebuild `data/semantic-atlas-corpus.json` from scratch using fresh live BharatGen Param 2 API calls across all 123 samples and 5 Matryoshka dimensions:

```bash
PARAM2_API_KEY="your-bharatgen-api-key" npx --yes tsx scripts/build-corpus.ts
```

---

## 11. Firebase Hosting & Cloud Functions Production Deployment

The repository includes a production-ready Firebase Hosting + Cloud Functions v2 Express proxy configuration (`firebase.json`, `.firebaserc`, `functions/`):

- **Firebase Hosting** serves the static SPA bundle from `dist/` with security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`), immutable asset caching, and SPA fallback routing.
- **Firebase Cloud Functions v2 (`api` in `asia-south1`)** serves `/api/health`, `/api/status`, `/api/corpus`, and `/api/embed`, securely reading `PARAM2_API_KEY` from Google Cloud Secret Manager (`defineSecret`).

### Deploy Steps (Requires Firebase CLI Auth & Blaze Plan for Functions v2)

```bash
# 1. Authenticate with Firebase and select/link your project
firebase login
firebase use --add

# 2. Store server-side secrets securely in Google Cloud Secret Manager
firebase functions:secrets:set PARAM2_API_KEY
# (Optional) firebase functions:secrets:set ADMIN_PASSCODE

# 3. Install Cloud Functions dependencies & verify build
npm --prefix functions install
npm --prefix functions run build

# 4. Build frontend production bundle and deploy Hosting + Functions
npm run build
firebase deploy --only hosting,functions
```

> Note: Firebase Cloud Functions v2 requires the project to be on the Firebase **Blaze (pay-as-you-go)** billing plan.

---

## 12. Repository Structure & Competition Presentation

```text
├── data/
│   └── semantic-atlas-corpus.json   # 123 real Param 2 2048-d vectors + MRL & TF-IDF metrics
├── functions/                       # Firebase Cloud Functions v2 Express proxy for /api/**
│   ├── package.json
│   ├── tsconfig.json
│   └── src/index.ts
├── public/
│   └── Semantic-Atlas-BharatGen-Embeddathon.pptx  # 12-slide competition deck
├── scripts/
│   ├── build-corpus.ts              # Offline Param 2 sweep + PCA/UMAP/clustering pipeline
│   └── build-presentation.mjs       # Reproducible PptxGenJS 12-slide deck generator
├── src/
│   ├── components/                  # Observatory UI views, Three.js stage, controls
│   ├── lib/                         # Pure linear algebra, clustering, 22-language registry, tests
│   └── types/                       # Shared TypeScript interfaces
├── firebase.json                    # Firebase Hosting + /api/** rewrite + security headers
├── server.ts                        # Express + Vite dev/prod server with Param 2 proxy
└── README.md
```

---

## 13. Scientific Limitations & Responsible Use

1. **Corpus Scale**: Evaluation benchmarks reflect a curated **123-sample, 10-concept** multilingual probe dataset rather than web-scale noisy IR corpora; cross-language recall metrics should be interpreted as controlled concept-alignment validation.
2. **Awaiting Native Validation**: Eight low-resource Scheduled Languages (`brx`, `doi`, `ks`, `kok`, `mai`, `mni`, `sat`, `sd`) carry explicit *Awaiting Validation* tags pending domain-expert native-speaker review.
3. **Dimensionality Reduction Distortion**: Both UMAP 3D and PCA 3D compress 2048 dimensions into 3 axes; exact semantic relationships should always be verified using the displayed 2048-d cosine similarity values rather than visual proximity alone.
