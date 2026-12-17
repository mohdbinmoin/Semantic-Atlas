import fs from 'node:fs';
import path from 'node:path';
import PptxGenJS from 'pptxgenjs';

const ROOT = process.cwd();
const OUT_PUBLIC = path.join(ROOT, 'public', 'Semantic-Atlas-BharatGen-Embeddathon.pptx');
const ARTIFACT_DIR = path.join(
  ROOT,
  '.aistudio',
  'artifacts',
  'brain',
  '24e25cff-abf3-43c3-bb28-69588e621e1c',
);
const OUT_ARTIFACT = path.join(ARTIFACT_DIR, 'Semantic-Atlas-BharatGen-Embeddathon.pptx');

// Verified screenshots captured via Playwright from the running Semantic Atlas app
const IMG_UNIVERSE_HERO = path.join(ROOT, '.playwright-cli', 'r4-universe.png');
const IMG_INSPECTOR = path.join(ROOT, '.playwright-cli', 'deck-universe-inspector.png');
const IMG_BRIDGE = path.join(ROOT, '.playwright-cli', 'deck-bridge.png');
const IMG_SIMILARITY = path.join(ROOT, '.playwright-cli', 'deck-similarity.png');
const IMG_MATRYOSHKA = path.join(ROOT, '.playwright-cli', 'deck-matryoshka.png');
const IMG_CLUSTERS = path.join(ROOT, '.playwright-cli', 'r4-clusters.png');
const IMG_DATASET = path.join(ROOT, '.playwright-cli', 'r4-dataset.png');

for (const img of [
  IMG_UNIVERSE_HERO,
  IMG_INSPECTOR,
  IMG_BRIDGE,
  IMG_SIMILARITY,
  IMG_MATRYOSHKA,
  IMG_CLUSTERS,
  IMG_DATASET,
]) {
  if (!fs.existsSync(img)) {
    throw new Error(`Required presentation screenshot missing: ${img}`);
  }
}

// Color Palette (Astronomical Observatory + Vibrant Indic Spectrum)
const C = {
  bgDark: '060913',
  surfaceDark: '0E1526',
  borderDark: '24304A',
  bgLight: 'F8FAFC',
  surfaceLight: 'FFFFFF',
  borderLight: 'CBD5E1',
  textDark: '0F172A',
  textMutedLight: '475569',
  textWhite: 'F8FAFC',
  textMutedDark: '94A3B8',
  amber: 'E5A93C',
  amberBright: 'FBBF24',
  cyan: '38BDF8',
  blue: '3B82F6',
  emerald: '10B981',
  rose: 'F43F5E',
  violet: 'A78BFA',
  teal: '14B8A6',
};

const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
pptx.author = 'Semantic Atlas Engineering Team';
pptx.company = 'BharatGen Embeddathon Submission';
pptx.subject = '22-Language Multilingual Semantic Observatory powered by BharatGen Param 2 Embedding';
pptx.title = 'Semantic Atlas — The Universe of Indian Meaning';

function addFooter(slide, slideNum, dark = true) {
  const txtColor = dark ? C.textMutedDark : C.textMutedLight;
  const lineColor = dark ? C.borderDark : C.borderLight;
  slide.addShape(pptx.ShapeType.line, {
    x: 0.6,
    y: 7.02,
    w: 12.133,
    h: 0,
    line: { color: lineColor, width: 0.75 },
  });
  slide.addText('SEMANTIC ATLAS  ·  BHARATGEN PARAM 2 EMBEDDING (1.4B)', {
    x: 0.6,
    y: 7.08,
    w: 8.5,
    h: 0.3,
    fontFace: 'Segoe UI',
    fontSize: 9,
    bold: true,
    color: txtColor,
    charSpacing: 1.2,
  });
  slide.addText(`${slideNum} / 12`, {
    x: 11.4,
    y: 7.08,
    w: 1.33,
    h: 0.3,
    fontFace: 'Consolas',
    fontSize: 9.5,
    bold: true,
    color: dark ? C.amber : C.blue,
    align: 'right',
  });
}

function addSlideHeader(slide, kicker, title, accentHex, dark = true) {
  slide.addText(kicker.toUpperCase(), {
    x: 0.6,
    y: 0.38,
    w: 11.5,
    h: 0.28,
    fontFace: 'Consolas',
    fontSize: 10.5,
    bold: true,
    color: accentHex,
    charSpacing: 1.8,
  });
  slide.addText(title, {
    x: 0.6,
    y: 0.68,
    w: 12.1,
    h: 0.56,
    fontFace: 'Segoe UI',
    fontSize: 27,
    bold: true,
    color: dark ? C.textWhite : C.textDark,
  });
}

// ============================================================================
// SLIDE 1: SEMANTIC ATLAS (HERO TITLE SLIDE)
// ============================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.bgDark };

  // Full-bleed dark right hero screenshot preview framed cleanly
  s.addImage({
    path: IMG_UNIVERSE_HERO,
    x: 6.35,
    y: 0.95,
    w: 6.45,
    h: 4.03,
    rounding: true,
  });
  s.addShape(pptx.ShapeType.rect, {
    x: 6.35,
    y: 0.95,
    w: 6.45,
    h: 4.03,
    fill: { color: C.bgDark, transparency: 100 },
    line: { color: C.amber, width: 1.4 },
  });

  // Top amber rule & badge
  s.addShape(pptx.ShapeType.rect, {
    x: 0.65,
    y: 0.85,
    w: 1.1,
    h: 0.06,
    fill: { color: C.amber },
    line: { type: 'none' },
  });
  s.addText('BHARATGEN EMBEDDATHON  ·  PRODUCTION SUBMISSION', {
    x: 0.65,
    y: 1.05,
    w: 5.5,
    h: 0.3,
    fontFace: 'Consolas',
    fontSize: 10.5,
    bold: true,
    color: C.cyan,
    charSpacing: 1.4,
  });

  s.addText('SEMANTIC\nATLAS', {
    x: 0.65,
    y: 1.45,
    w: 5.5,
    h: 1.6,
    fontFace: 'Segoe UI',
    fontSize: 48,
    bold: true,
    color: C.textWhite,
    lineSpacingMultiple: 0.95,
  });

  s.addText('The Universe of Indian Meaning', {
    x: 0.65,
    y: 3.12,
    w: 5.5,
    h: 0.42,
    fontFace: 'Segoe UI',
    fontSize: 20,
    bold: true,
    color: C.amberBright,
  });

  s.addText('22 languages. Countless meanings. One semantic universe.', {
    x: 0.65,
    y: 3.62,
    w: 5.4,
    h: 0.45,
    fontFace: 'Segoe UI',
    fontSize: 15,
    color: 'CBD5E1',
  });

  // 3 Clean KPI chips along lower-left
  const heroMetrics = [
    { val: '22 + EN', lbl: 'Scheduled Languages', col: C.cyan },
    { val: '2048-d', lbl: 'Param 2 Embedding Space', col: C.amber },
    { val: '100%', lbl: 'Cross-Lang Top-1 (n=123)', col: C.emerald },
  ];
  heroMetrics.forEach((m, idx) => {
    const x = 0.65 + idx * 1.88;
    s.addShape(pptx.ShapeType.rect, {
      x,
      y: 4.35,
      w: 1.75,
      h: 0.95,
      fill: { color: C.surfaceDark },
      line: { color: C.borderDark, width: 1 },
    });
    s.addShape(pptx.ShapeType.rect, {
      x,
      y: 4.35,
      w: 1.75,
      h: 0.05,
      fill: { color: m.col },
      line: { color: m.col, width: 0 },
    });
    s.addText(m.val, {
      x: x + 0.1,
      y: 4.48,
      w: 1.55,
      h: 0.36,
      fontFace: 'Consolas',
      fontSize: 18,
      bold: true,
      color: m.col,
    });
    s.addText(m.lbl, {
      x: x + 0.1,
      y: 4.86,
      w: 1.55,
      h: 0.36,
      fontFace: 'Segoe UI',
      fontSize: 9.5,
      color: 'CBD5E1',
    });
  });

  // Indic Unicode Showcase Strip
  s.addShape(pptx.ShapeType.rect, {
    x: 0.65,
    y: 5.58,
    w: 12.15,
    h: 1.15,
    fill: { color: C.surfaceDark },
    line: { color: C.borderDark, width: 1 },
  });
  s.addText('MULTILINGUAL UNICODE OBSERVATORY ACROSS 4 LANGUAGE FAMILIES & 12+ SCRIPTS', {
    x: 0.85,
    y: 5.68,
    w: 11.75,
    h: 0.24,
    fontFace: 'Consolas',
    fontSize: 9,
    bold: true,
    color: C.amber,
    charSpacing: 1.2,
  });
  s.addText(
    'മലയാളം  ·  हिन्दी  ·  தமிழ்  ·  తెలుగు  ·  বাংলা  ·  मराठी  ·  ગુજરાતી  ·  ಕನ್ನಡ  ·  ਪੰਜਾਬੀ  ·  ଓଡ଼ିଆ  ·  অসমীয়া  ·  اردو  ·  ᱥᱟᱱᱛᱟᱲᱤ  ·  ꯃꯩꯇꯩꯂꯣꯟ  ·  سنڌي',
    {
      x: 0.85,
      y: 5.98,
      w: 11.75,
      h: 0.62,
      fontFace: 'Segoe UI',
      fontSize: 14.5,
      color: C.textWhite,
      align: 'center',
    },
  );

  addFooter(s, 1, true);
  s.addNotes(
    'Welcome to Semantic Atlas — The Universe of Indian Meaning. Built exclusively on BharatGen Param 2 Embedding (bharatgenai/Param2-Embedding-1.4B), Semantic Atlas transforms text across all 22 Eighth Schedule Indian languages and English into a real, mathematically grounded 3D observatory. Every coordinate, cosine distance, and cross-lingual bridge comes strictly from 2048-d vectors and deterministic linear algebra — zero LLMs, zero fabricated metrics.',
  );
}

// ============================================================================
// SLIDE 2: THE PROBLEM (LIGHT EDITORIAL CONTRAST SLIDE)
// ============================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.bgLight };
  addSlideHeader(
    s,
    '02 · The Problem',
    'India’s Multilingual Digital Divide in Search & Discovery',
    C.rose,
    false,
  );

  const problems = [
    {
      num: '01',
      accent: C.rose,
      title: '22 Scheduled Languages, 12+ Distinct Scripts',
      body: 'Indo-Aryan, Dravidian, Sino-Tibetan, and Austroasiatic languages share concepts daily—yet lexical overlap across Devanagari, Malayalam, Tamil, Ol Chiki, Meitei Mayek, and RTL Perso-Arabic is near zero.',
      stat: '17.34% Recall@5',
      sub: 'Conventional TF-IDF word + char n-gram failure rate on our 123-sample corpus',
    },
    {
      num: '02',
      accent: C.blue,
      title: 'Black-Box Vector APIs Without Spatial Observability',
      body: 'Engineers and linguists rarely see how multilingual embeddings organize meaning, where low-resource scripts fail to cluster cleanly, or how dimension truncation degrades cross-script precision.',
      stat: '2048-d Opacity',
      sub: 'Standard APIs return raw floats with zero cluster diagnostics or outlier checks',
    },
    {
      num: '03',
      accent: C.amber,
      title: 'Hype Over Honest Coverage Reporting',
      body: 'Many benchmarks extrapolate high-resource Hindi/English results to low-resource Eighth Schedule languages (Bodo, Santali, Dogri, Kashmiri, Manipuri) without flagging unverified coverage.',
      stat: '8 Languages',
      sub: 'Require explicit "Awaiting Validation" disclosure rather than synthetic claims',
    },
  ];

  problems.forEach((p, i) => {
    const x = 0.6 + i * 4.12;
    s.addShape(pptx.ShapeType.rect, {
      x,
      y: 1.55,
      w: 3.88,
      h: 4.95,
      fill: { color: C.surfaceLight },
      line: { color: C.borderLight, width: 1 },
    });
    s.addShape(pptx.ShapeType.rect, {
      x,
      y: 1.55,
      w: 3.88,
      h: 0.08,
      fill: { color: p.accent },
      line: { color: p.accent, width: 0 },
    });
    s.addText(p.num, {
      x: x + 0.25,
      y: 1.82,
      w: 1.0,
      h: 0.4,
      fontFace: 'Consolas',
      fontSize: 22,
      bold: true,
      color: p.accent,
    });
    s.addText(p.title, {
      x: x + 0.25,
      y: 2.3,
      w: 3.38,
      h: 0.72,
      fontFace: 'Segoe UI',
      fontSize: 16,
      bold: true,
      color: C.textDark,
    });
    s.addText(p.body, {
      x: x + 0.25,
      y: 3.12,
      w: 3.38,
      h: 1.75,
      fontFace: 'Segoe UI',
      fontSize: 12.5,
      color: C.textMutedLight,
      lineSpacingMultiple: 1.25,
    });
    s.addShape(pptx.ShapeType.rect, {
      x: x + 0.25,
      y: 5.05,
      w: 3.38,
      h: 1.15,
      fill: { color: 'F1F5F9' },
      line: { color: C.borderLight, width: 0.75 },
    });
    s.addText(p.stat, {
      x: x + 0.4,
      y: 5.18,
      w: 3.08,
      h: 0.38,
      fontFace: 'Consolas',
      fontSize: 17,
      bold: true,
      color: p.accent,
    });
    s.addText(p.sub, {
      x: x + 0.4,
      y: 5.58,
      w: 3.08,
      h: 0.52,
      fontFace: 'Segoe UI',
      fontSize: 10,
      color: C.textMutedLight,
    });
  });

  addFooter(s, 2, false);
  s.addNotes(
    'India speaks 22 constitutionally scheduled languages across 4 distinct language families and over a dozen scripts. Keyword search and TF-IDF completely break across scripts, achieving only 17.34% Recall@5 on our parallel concept corpus. Meanwhile, developers lack transparent tools to inspect high-dimensional vector geometry, audit Matryoshka compression trade-offs, and honestly separate verified languages from lower-resource scripts awaiting native validation.',
  );
}

// ============================================================================
// SLIDE 3: THE USE CASE (DARK OBSERVATORY SLIDE)
// ============================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.bgDark };
  addSlideHeader(
    s,
    '03 · The Use Case',
    'One Query in Any Script Retrieves Citizen & Scientific Knowledge Across India',
    C.amber,
    true,
  );

  // Left: Real Citizen / Educator Anchor Query Card
  s.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 1.5,
    w: 5.1,
    h: 5.1,
    fill: { color: C.surfaceDark },
    line: { color: C.amber, width: 1.25 },
  });
  s.addText('LIVE MULTILINGUAL QUERY EXAMPLE', {
    x: 0.85,
    y: 1.72,
    w: 4.6,
    h: 0.28,
    fontFace: 'Consolas',
    fontSize: 10,
    bold: true,
    color: C.amber,
  });
  s.addText('Malayalam · Education Domain', {
    x: 0.85,
    y: 2.08,
    w: 4.6,
    h: 0.32,
    fontFace: 'Segoe UI',
    fontSize: 14,
    bold: true,
    color: C.cyan,
  });
  s.addText('വിദ്യാഭ്യാസം എല്ലാവർക്കും ലഭ്യമാകണം', {
    x: 0.85,
    y: 2.48,
    w: 4.6,
    h: 0.85,
    fontFace: 'Segoe UI',
    fontSize: 20,
    bold: true,
    color: C.textWhite,
  });
  s.addText('"Education should be accessible to everyone."', {
    x: 0.85,
    y: 3.35,
    w: 4.6,
    h: 0.38,
    fontFace: 'Segoe UI',
    fontSize: 12.5,
    italic: true,
    color: C.textMutedDark,
  });

  const useCases = [
    {
      role: 'Digital Public Infrastructure',
      desc: 'Citizen portals match grievances or schemes across state languages without brittle translation pipelines.',
    },
    {
      role: 'Agriculture & Monsoon Advisories',
      desc: 'Connect Santali, Odia, Punjabi, and Malayalam soil & rainfall advisories inside one shared semantic index.',
    },
    {
      role: 'AI Engineers & Linguists',
      desc: 'Audit how Param 2 maps low-resource scripts (Ol Chiki, Meitei Mayek, Perso-Arabic) relative to Hindi or Tamil.',
    },
  ];
  useCases.forEach((u, i) => {
    const y = 3.92 + i * 0.85;
    s.addShape(pptx.ShapeType.rect, {
      x: 0.85,
      y,
      w: 0.06,
      h: 0.65,
      fill: { color: [C.cyan, C.emerald, C.amber][i] },
      line: { width: 0 },
    });
    s.addText(u.role, {
      x: 1.05,
      y,
      w: 4.4,
      h: 0.26,
      fontFace: 'Segoe UI',
      fontSize: 12,
      bold: true,
      color: C.textWhite,
    });
    s.addText(u.desc, {
      x: 1.05,
      y: y + 0.26,
      w: 4.4,
      h: 0.45,
      fontFace: 'Segoe UI',
      fontSize: 10.5,
      color: C.textMutedDark,
    });
  });

  // Right: Real Top Cross-Script Matches Measured by Param 2
  s.addShape(pptx.ShapeType.rect, {
    x: 6.0,
    y: 1.5,
    w: 6.73,
    h: 5.1,
    fill: { color: '0A0F1D' },
    line: { color: C.borderDark, width: 1 },
  });
  s.addText('REAL PARAM 2 2048-D CROSS-SCRIPT RETRIEVAL (MEASURED)', {
    x: 6.25,
    y: 1.72,
    w: 6.2,
    h: 0.28,
    fontFace: 'Consolas',
    fontSize: 10,
    bold: true,
    color: C.cyan,
  });

  const matches = [
    { lang: 'Kannada (ಕನ್ನಡ)', cos: '0.9605', text: 'ಶಿಕ್ಷಣವು ಪ್ರತಿಯೊಬ್ಬರಿಗೂ ಲಭ್ಯವಾಗಬೇಕು.', col: C.rose },
    { lang: 'Konkani (कोंकणी)', cos: '0.9558', text: 'शिक्षण दरेकल्या खातीर उपलब्ध आसूंक जाय।', col: C.emerald },
    { lang: 'Assamese (অসমীয়া)', cos: '0.9550', text: 'শিক্ষা সকলোৰে বাবে সহজলভ্য হ’ব লাগে।', col: C.cyan },
    { lang: 'Odia (ଓଡ଼ିଆ)', cos: '0.9515', text: 'ଶିକ୍ଷା ସମସ୍ତଙ୍କ ପାଇଁ ଉପଲବ୍ଧ ହେବା ଉଚିତ୍।', col: C.blue },
    { lang: 'Punjabi (ਪੰਜਾਬੀ)', cos: '0.9514', text: 'ਸਿੱਖਿਆ ਹਰ ਕਿਸੇ ਲਈ ਉਪਲਬਧ ਹੋਣੀ ਚਾਹੀਦੀ ਹੈ।', col: C.amber },
  ];
  matches.forEach((m, idx) => {
    const y = 2.15 + idx * 0.86;
    s.addShape(pptx.ShapeType.rect, {
      x: 6.25,
      y,
      w: 6.23,
      h: 0.74,
      fill: { color: C.surfaceDark },
      line: { color: C.borderDark, width: 0.75 },
    });
    s.addShape(pptx.ShapeType.rect, {
      x: 6.25,
      y,
      w: 0.08,
      h: 0.74,
      fill: { color: m.col },
      line: { width: 0 },
    });
    s.addText(m.lang, {
      x: 6.45,
      y: y + 0.08,
      w: 4.3,
      h: 0.25,
      fontFace: 'Segoe UI',
      fontSize: 11.5,
      bold: true,
      color: C.textWhite,
    });
    s.addText(`cos ${m.cos}`, {
      x: 11.0,
      y: y + 0.08,
      w: 1.35,
      h: 0.25,
      fontFace: 'Consolas',
      fontSize: 12,
      bold: true,
      color: C.cyan,
      align: 'right',
    });
    s.addText(m.text, {
      x: 6.45,
      y: y + 0.36,
      w: 5.9,
      h: 0.3,
      fontFace: 'Segoe UI',
      fontSize: 12,
      color: 'CBD5E1',
    });
  });

  addFooter(s, 3, true);
  s.addNotes(
    'Consider an education policy sentence in Malayalam: "വിദ്യാഭ്യാസം എല്ലാവർക്കും ലഭ്യമാകണം". Without translating into a pivot language, BharatGen Param 2 aligns that Malayalam sentence with Kannada at cosine 0.9605, Konkani at 0.9558, Assamese at 0.9550, Odia at 0.9515, and Punjabi at 0.9514. Every number on this slide is directly measured from our server-computed 2048-d corpus.',
  );
}

// ============================================================================
// SLIDE 4: THE SOLUTION (SEMANTIC ATLAS + COMPLIANCE PILLARS)
// ============================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.bgDark };
  addSlideHeader(
    s,
    '04 · The Solution',
    'Semantic Atlas: An Interactive Observatory Built Around Param 2',
    C.cyan,
    true,
  );

  const pillars = [
    {
      tag: 'OBSERVATORY 01',
      title: '3D Three.js Semantic Universe',
      col: C.amber,
      desc: 'Navigable 3D manifold combining volumetric topic nebulae, dual-layer stars, nearest-neighbour constellation filaments, and real-time 2D Indic script labels.',
    },
    {
      tag: 'OBSERVATORY 02',
      title: '22-Language Cross-Script Bridge',
      col: C.cyan,
      desc: 'Measure cross-lingual alignment arcs with calibrated Cosine Threshold and Top-K controls, RTL Perso-Arabic layout, and 1-click 3D bridge focus.',
    },
    {
      tag: 'OBSERVATORY 03',
      title: 'Quantitative Experiment Lab',
      col: C.emerald,
      desc: 'Live 2048-d Thought Probe, NxN Pairwise Similarity Heatmap, Matryoshka Compression Lab (2048d to 128d), and Z-Score Statistical Outlier detector.',
    },
    {
      tag: 'OBSERVATORY 04',
      title: 'Transparent Research & Clustering',
      col: C.violet,
      desc: 'Interactive K-means++, DBSCAN, and HDBSCAN density clustering, live TF-IDF baseline audit, and honest Verified vs Awaiting Validation disclosures.',
    },
  ];

  pillars.forEach((p, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 0.6 + col * 6.2;
    const y = 1.52 + row * 2.15;
    s.addShape(pptx.ShapeType.rect, {
      x,
      y,
      w: 5.93,
      h: 1.92,
      fill: { color: C.surfaceDark },
      line: { color: C.borderDark, width: 1 },
    });
    s.addShape(pptx.ShapeType.rect, {
      x,
      y,
      w: 0.1,
      h: 1.92,
      fill: { color: p.col },
      line: { width: 0 },
    });
    s.addText(p.tag, {
      x: x + 0.28,
      y: y + 0.2,
      w: 5.4,
      h: 0.24,
      fontFace: 'Consolas',
      fontSize: 9.5,
      bold: true,
      color: p.col,
    });
    s.addText(p.title, {
      x: x + 0.28,
      y: y + 0.48,
      w: 5.4,
      h: 0.36,
      fontFace: 'Segoe UI',
      fontSize: 16.5,
      bold: true,
      color: C.textWhite,
    });
    s.addText(p.desc, {
      x: x + 0.28,
      y: y + 0.92,
      w: 5.4,
      h: 0.85,
      fontFace: 'Segoe UI',
      fontSize: 12,
      color: 'CBD5E1',
      lineSpacingMultiple: 1.2,
    });
  });

  // Strict Model Compliance Banner at bottom
  s.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 5.92,
    w: 12.13,
    h: 0.82,
    fill: { color: '0D2129' },
    line: { color: C.emerald, width: 1.2 },
  });
  s.addText('STRICT BHARATGEN MODEL COMPLIANCE', {
    x: 0.85,
    y: 6.02,
    w: 4.5,
    h: 0.24,
    fontFace: 'Consolas',
    fontSize: 10,
    bold: true,
    color: C.emerald,
  });
  s.addText(
    'bharatgenai/Param2-Embedding-1.4B is the ONLY AI model used anywhere in Semantic Atlas. Zero LLMs, zero generative APIs, zero external translation or reranking models.',
    {
      x: 0.85,
      y: 6.28,
      w: 11.6,
      h: 0.36,
      fontFace: 'Segoe UI',
      fontSize: 12,
      color: C.textWhite,
    },
  );

  addFooter(s, 4, true);
  s.addNotes(
    'Semantic Atlas answers all three challenges with four integrated modules: a full-screen Three.js 3D semantic universe, a 22-language cross-script bridge observatory, a quantitative experiment lab, and a research provenance & clustering suite. Crucially, BharatGen Param 2 Embedding is the sole AI model in the entire system.',
  );
}

// ============================================================================
// SLIDE 5: HOW IT WORKS (LIGHT SCIENTIFIC PIPELINE SLIDE)
// ============================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.bgLight };
  addSlideHeader(
    s,
    '05 · How It Works',
    'Separating Param 2 Neural Representations from Deterministic Math',
    C.blue,
    false,
  );

  const stages = [
    {
      step: 'STAGE 1',
      title: 'Indic Unicode Input',
      col: C.amber,
      badge: 'CONVENTIONAL LOGIC',
      items: [
        '• Supports all 22 scheduled scripts + EN',
        '• RTL Perso-Arabic formatting (ur, ks, sd)',
        '• Unicode block detector suggests script family without AI',
      ],
    },
    {
      step: 'STAGE 2',
      title: 'Param 2 Embedding API',
      col: C.emerald,
      badge: 'ONLY AI MODEL',
      items: [
        '• POST /v1/embeddings (param2-embedding)',
        '• Server-side Bearer auth + SHA-256 cache',
        '• Returns 2048-d or MRL 1024/512/256/128-d L2-normalized Float32 vectors',
      ],
    },
    {
      step: 'STAGE 3',
      title: 'Deterministic Geometry',
      col: C.blue,
      badge: 'PURE LINEAR ALGEBRA',
      items: [
        '• Exact cosine (u · v) & Euclidean distance',
        '• UMAP 3D & Dual Gram PCA (42.0% var)',
        '• K-means++, DBSCAN, HDBSCAN & Z-score outliers',
      ],
    },
    {
      step: 'STAGE 4',
      title: 'Interactive Observatory',
      col: C.violet,
      badge: 'WEBGL + UI',
      items: [
        '• Three.js navigable 3D starfield & filaments',
        '• Live thought placement via k=6 cosine k-NN',
        '• Real-time similarity heatmaps & bridge arcs',
      ],
    },
  ];

  stages.forEach((st, idx) => {
    const x = 0.6 + idx * 3.12;
    s.addShape(pptx.ShapeType.rect, {
      x,
      y: 1.55,
      w: 2.86,
      h: 3.65,
      fill: { color: C.surfaceLight },
      line: { color: C.borderLight, width: 1 },
    });
    s.addShape(pptx.ShapeType.rect, {
      x,
      y: 1.55,
      w: 2.86,
      h: 0.42,
      fill: { color: st.col },
      line: { width: 0 },
    });
    s.addText(`${st.step}  ·  ${st.badge}`, {
      x: x + 0.12,
      y: 1.63,
      w: 2.62,
      h: 0.28,
      fontFace: 'Consolas',
      fontSize: 9,
      bold: true,
      color: C.textWhite,
    });
    s.addText(st.title, {
      x: x + 0.18,
      y: 2.15,
      w: 2.5,
      h: 0.45,
      fontFace: 'Segoe UI',
      fontSize: 15,
      bold: true,
      color: C.textDark,
    });
    s.addText(st.items.join('\n\n'), {
      x: x + 0.18,
      y: 2.75,
      w: 2.5,
      h: 2.25,
      fontFace: 'Segoe UI',
      fontSize: 11.2,
      color: C.textMutedLight,
      lineSpacingMultiple: 1.18,
    });
    if (idx < 3) {
      s.addText('→', {
        x: x + 2.84,
        y: 3.15,
        w: 0.3,
        h: 0.4,
        fontFace: 'Segoe UI',
        fontSize: 20,
        bold: true,
        color: C.blue,
        align: 'center',
      });
    }
  });

  // Documented Model Invocation Audit Strip
  s.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 5.45,
    w: 12.13,
    h: 1.32,
    fill: { color: 'EFF6FF' },
    line: { color: C.blue, width: 1 },
  });
  s.addText('AUDITED PARAM 2 INVOCATION BOUNDARY', {
    x: 0.85,
    y: 5.58,
    w: 11.6,
    h: 0.25,
    fontFace: 'Consolas',
    fontSize: 10,
    bold: true,
    color: C.blue,
  });
  s.addText(
    '1) scripts/build-corpus.ts (offline batch sweep at 2048/1024/512/256/128-d)   ·   2) POST /api/embed (live unseen query proxy with SHA-256 cache & rate limit)   ·   3) POST /api/admin/import (authenticated bulk sample projection). Everything else is deterministic math.',
    {
      x: 0.85,
      y: 5.9,
      w: 11.6,
      h: 0.72,
      fontFace: 'Segoe UI',
      fontSize: 12,
      color: C.textDark,
      lineSpacingMultiple: 1.25,
    },
  );

  addFooter(s, 5, false);
  s.addNotes(
    'This four-stage pipeline enforces a strict boundary between neural representation and deterministic computation. Param 2 converts raw multilingual Unicode strings into L2-normalized vectors. All downstream 3D UMAP and Gram-matrix PCA coordinates, cosine similarities, cluster assignments, and outlier Z-scores are 100% deterministic mathematics implemented and unit-tested in TypeScript.',
  );
}

// ============================================================================
// SLIDE 6: THE SEMANTIC UNIVERSE (REAL 3D INSPECTOR SCREENSHOT)
// ============================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.bgDark };
  addSlideHeader(
    s,
    '06 · The Semantic Universe',
    'Navigating 2048-d Multilingual Meaning in Interactive 3D Space',
    C.amber,
    true,
  );

  s.addImage({
    path: IMG_INSPECTOR,
    x: 0.6,
    y: 1.45,
    w: 8.35,
    h: 5.22,
  });
  s.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 1.45,
    w: 8.35,
    h: 5.22,
    fill: { color: C.bgDark, transparency: 100 },
    line: { color: C.borderDark, width: 1.2 },
  });

  // Right explanatory rail
  const universeNotes = [
    {
      col: C.amber,
      t: 'Selected Star & Inspector Drawer',
      d: 'Malayalam education anchor highlighted with orbital ring, showing exact UMAP 3D coordinates, cluster ID, dataset license, and top cross-lingual neighbours.',
    },
    {
      col: C.cyan,
      t: 'UMAP 3D ↔ PCA 3D Manifold Switch',
      d: 'Toggle non-linear cosine UMAP topology vs linear Dual Gram PCA (PC1 17.0%, PC2 14.3%, PC3 10.7% variance).',
    },
    {
      col: C.emerald,
      t: '22-Language Matrix & Topic Jump',
      d: 'Filter by any Eighth Schedule script or fly the camera straight into Education, Science, Agriculture, Digital Infra, History, or Culture.',
    },
    {
      col: C.rose,
      t: 'Inline "Probe Thought" Projection',
      d: 'Embed an unseen sentence live on the server and place it beside its k=6 nearest semantic anchors in 3D space.',
    },
  ];
  universeNotes.forEach((n, idx) => {
    const y = 1.45 + idx * 1.34;
    s.addShape(pptx.ShapeType.rect, {
      x: 9.2,
      y,
      w: 3.53,
      h: 1.2,
      fill: { color: C.surfaceDark },
      line: { color: C.borderDark, width: 0.9 },
    });
    s.addShape(pptx.ShapeType.rect, {
      x: 9.2,
      y,
      w: 0.08,
      h: 1.2,
      fill: { color: n.col },
      line: { width: 0 },
    });
    s.addText(n.t, {
      x: 9.4,
      y: y + 0.1,
      w: 3.2,
      h: 0.3,
      fontFace: 'Segoe UI',
      fontSize: 12,
      bold: true,
      color: C.textWhite,
    });
    s.addText(n.d, {
      x: 9.4,
      y: y + 0.42,
      w: 3.2,
      h: 0.72,
      fontFace: 'Segoe UI',
      fontSize: 10.3,
      color: 'CBD5E1',
      lineSpacingMultiple: 1.15,
    });
  });

  addFooter(s, 6, true);
  s.addNotes(
    'Here is the live Semantic Universe captured directly from our application. Every glowing star corresponds to a real Param 2 2048-d vector across 123 samples. Clicking any star highlights its semantic neighbourhood, renders native Indic scripts cleanly via Three.js projected overlays, and allows one-click transition into the Language Bridge.',
  );
}

// ============================================================================
// SLIDE 7: INDIA'S LANGUAGE BRIDGE + HONEST COVERAGE DISCLOSURE
// ============================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.bgDark };
  addSlideHeader(
    s,
    '07 · India’s Language Bridge',
    'Cross-Script Alignment & Honest 22-Language Coverage Reporting',
    C.cyan,
    true,
  );

  s.addImage({
    path: IMG_BRIDGE,
    x: 0.6,
    y: 1.45,
    w: 7.55,
    h: 4.72,
  });
  s.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 1.45,
    w: 7.55,
    h: 4.72,
    fill: { color: C.bgDark, transparency: 100 },
    line: { color: C.cyan, width: 1 },
  });

  // Honest Language Status Breakdown Panel
  s.addShape(pptx.ShapeType.rect, {
    x: 8.38,
    y: 1.45,
    w: 4.35,
    h: 5.3,
    fill: { color: C.surfaceDark },
    line: { color: C.borderDark, width: 1 },
  });
  s.addText('HONEST COVERAGE AUDIT (22 + EN)', {
    x: 8.6,
    y: 1.65,
    w: 3.9,
    h: 0.28,
    fontFace: 'Consolas',
    fontSize: 10,
    bold: true,
    color: C.amber,
  });

  const tiers = [
    {
      badge: '12 SCHEDULED + ENGLISH  ·  98 VERIFIED SAMPLES',
      col: C.emerald,
      title: 'Verified Parallel Languages',
      langs:
        'Assamese, Bengali, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu, Urdu + English reference.',
    },
    {
      badge: '2 SCHEDULED LANGUAGES  ·  7 SAMPLES',
      col: C.cyan,
      title: 'Curated Reference Languages',
      langs: 'Nepali (1 verified, 2 curated demo) and Sanskrit (4 curated scientific & historical samples).',
    },
    {
      badge: '8 SCHEDULED LANGUAGES  ·  19 SAMPLES',
      col: C.amberBright,
      title: 'Explicitly "Awaiting Validation"',
      langs:
        'Bodo, Dogri, Kashmiri (RTL), Konkani, Maithili, Manipuri (Meitei Mayek), Santali (Ol Chiki), Sindhi (RTL). Included in Param 2 space and clearly flagged pending native-speaker benchmark review.',
    },
  ];
  tiers.forEach((t, i) => {
    const y = 2.08 + i * 1.54;
    s.addShape(pptx.ShapeType.rect, {
      x: 8.6,
      y,
      w: 3.9,
      h: 1.4,
      fill: { color: '090E1A' },
      line: { color: t.col, width: 0.9 },
    });
    s.addText(t.badge, {
      x: 8.75,
      y: y + 0.1,
      w: 3.6,
      h: 0.22,
      fontFace: 'Consolas',
      fontSize: 8.5,
      bold: true,
      color: t.col,
    });
    s.addText(t.title, {
      x: 8.75,
      y: y + 0.34,
      w: 3.6,
      h: 0.28,
      fontFace: 'Segoe UI',
      fontSize: 12.5,
      bold: true,
      color: C.textWhite,
    });
    s.addText(t.langs, {
      x: 8.75,
      y: y + 0.64,
      w: 3.6,
      h: 0.72,
      fontFace: 'Segoe UI',
      fontSize: 9.8,
      color: 'CBD5E1',
      lineSpacingMultiple: 1.12,
    });
  });

  // Caption under screenshot
  s.addText(
    'Left: Live Language Bridge Observatory mapping Malayalam to Kannada, Konkani, Assamese, Odia, Punjabi, Bengali, Telugu & Tamil with adjustable Cosine Threshold & Top-K controls.',
    {
      x: 0.6,
      y: 6.26,
      w: 7.55,
      h: 0.5,
      fontFace: 'Segoe UI',
      fontSize: 10.5,
      color: C.textMutedDark,
    },
  );

  addFooter(s, 7, true);
  s.addNotes(
    'While all 22 Eighth Schedule Indian languages are rendered in authentic Unicode scripts inside Semantic Atlas, scientific integrity requires distinguishing what has been formally benchmarked from what still needs validation. Twelve scheduled languages plus English form our 98 verified samples, Nepali and Sanskrit serve as curated references, and 8 low-resource languages—including Ol Chiki Santali, Meitei Mayek Manipuri, and RTL Kashmiri and Sindhi—are transparently marked Awaiting Validation.',
  );
}

// ============================================================================
// SLIDE 8: THE RESEARCH (REAL DATA CHARTS — LIGHT CONTRAST SLIDE)
// ============================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.bgLight };
  addSlideHeader(
    s,
    '08 · The Research',
    'Empirical Param 2 Evaluation vs TF-IDF Baseline & Matryoshka Compression',
    C.blue,
    false,
  );

  // Left Native Chart: Param 2 (2048-d) vs TF-IDF Baseline (%)
  s.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 1.45,
    w: 5.95,
    h: 4.35,
    fill: { color: C.surfaceLight },
    line: { color: C.borderLight, width: 1 },
  });
  s.addText('Param 2 (2048-d) vs TF-IDF Baseline (n = 123 samples)', {
    x: 0.8,
    y: 1.58,
    w: 5.55,
    h: 0.3,
    fontFace: 'Segoe UI',
    fontSize: 13,
    bold: true,
    color: C.textDark,
  });

  s.addChart(
    pptx.ChartType.bar,
    [
      {
        name: 'Param 2 (2048-d)',
        labels: ['Recall@5', 'Precision@5', 'Cross-Lang Acc', 'Cluster Purity'],
        values: [99.49, 93.05, 100.0, 72.36],
      },
      {
        name: 'TF-IDF (5,324 n-grams)',
        labels: ['Recall@5', 'Precision@5', 'Cross-Lang Acc', 'Cluster Purity'],
        values: [17.34, 17.12, 37.29, 18.7],
      },
    ],
    {
      x: 0.72,
      y: 1.95,
      w: 5.7,
      h: 3.15,
      barDir: 'col',
      barGrouping: 'clustered',
      chartColors: [C.blue, C.amber],
      showLegend: true,
      legendPos: 'b',
      showValue: true,
      dataLabelFormatCode: '0.0"%"',
      dataLabelFontSize: 9,
      valAxisMaxVal: 110,
      catAxisLabelFontSize: 10,
      valAxisLabelFontSize: 9,
    },
  );
  s.addText(
    'Silhouette Score (K=10):  Param 2 = 0.5553  vs  TF-IDF = 0.0274  (~20.3× higher separation)',
    {
      x: 0.8,
      y: 5.3,
      w: 5.55,
      h: 0.35,
      fontFace: 'Consolas',
      fontSize: 10.5,
      bold: true,
      color: C.blue,
    },
  );

  // Right Native Chart + Table: Matryoshka Dimension Sweep (2048 -> 128)
  s.addShape(pptx.ShapeType.rect, {
    x: 6.78,
    y: 1.45,
    w: 5.95,
    h: 4.35,
    fill: { color: C.surfaceLight },
    line: { color: C.borderLight, width: 1 },
  });
  s.addText('Matryoshka Sweep: Memory Footprint vs Recall@5 Fidelity', {
    x: 6.98,
    y: 1.58,
    w: 5.55,
    h: 0.3,
    fontFace: 'Segoe UI',
    fontSize: 13,
    bold: true,
    color: C.textDark,
  });

  s.addTable(
    [
      [
        { text: 'Dim', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF' } },
        { text: 'Storage / 1M', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF' } },
        { text: 'Recall@5', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF' } },
        { text: 'Cross-Lang', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF' } },
        { text: 'Pearson r', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF' } },
        { text: 'Latency', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF' } },
      ],
      ['2048-d', '7,812.5 MB', '99.49%', '100.0%', '1.0000', '1,147 ms'],
      ['1024-d', '3,906.3 MB', '99.49%', '100.0%', '0.9928', '525 ms'],
      ['512-d', '1,953.1 MB', '99.49%', '100.0%', '0.9838', '416 ms'],
      ['256-d', '976.6 MB', '99.66%', '100.0%', '0.9665', '303 ms'],
      [
        { text: '128-d', options: { bold: true, color: C.emerald } },
        { text: '488.3 MB (16× ↓)', options: { bold: true, color: C.emerald } },
        { text: '99.66%', options: { bold: true } },
        { text: '100.0%', options: { bold: true } },
        { text: '0.9016', options: { bold: true } },
        { text: '224 ms (5.1× ↓)', options: { bold: true, color: C.emerald } },
      ],
    ],
    {
      x: 6.98,
      y: 2.02,
      w: 5.55,
      rowH: 0.42,
      fontFace: 'Consolas',
      fontSize: 9.8,
      color: C.textDark,
      border: { pt: 0.75, color: C.borderLight },
      align: 'center',
      valign: 'middle',
    },
  );

  s.addText(
    'Direct BharatGen Param 2 API `dimensions` sweeps show zero retrieval degradation down to 128-d on this curated benchmark while cutting Float32 vector memory 16× and server API latency 5.1×.',
    {
      x: 6.98,
      y: 4.78,
      w: 5.55,
      h: 0.88,
      fontFace: 'Segoe UI',
      fontSize: 11.5,
      color: C.textMutedLight,
      lineSpacingMultiple: 1.2,
    },
  );

  // Bottom Highlight Callout
  s.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 5.98,
    w: 12.13,
    h: 0.82,
    fill: { color: 'ECFDF5' },
    line: { color: C.emerald, width: 1 },
  });
  s.addText(
    'Empirical Caveat: All numbers reflect our controlled 123-sample, 10-concept dataset (98 verified, 6 curated demo, 19 awaiting validation). Next phase scales evaluation to 10,000+ noisy real-world documents.',
    {
      x: 0.85,
      y: 6.14,
      w: 11.6,
      h: 0.5,
      fontFace: 'Segoe UI',
      fontSize: 11.5,
      color: C.textDark,
    },
  );

  addFooter(s, 8, false);
  s.addNotes(
    'On the left, BharatGen Param 2 achieves 99.49% Recall@5, 93.05% Precision@5, 100% cross-language top-1 accuracy, and a 0.5553 Silhouette score—more than 20x higher cluster separation than the 5,324-feature TF-IDF baseline. On the right, our real API Matryoshka sweep proves 128-d vectors cut memory 16x from 7.8 GB to 488 MB per million vectors and drop latency 5.1x while retaining 0.9016 Pearson cosine preservation.',
  );
}

// ============================================================================
// SLIDE 9: TECHNICAL ARCHITECTURE (PRODUCTION DEPLOYMENT & SECURITY)
// ============================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.bgDark };
  addSlideHeader(
    s,
    '09 · Technical Architecture',
    'Zero-Secret Client, Firebase Cloud Proxy & Deterministic Math Engine',
    C.emerald,
    true,
  );

  // 3 Architectural Columns
  const cols = [
    {
      tag: 'CLIENT BROWSER (SPA)',
      title: 'React 19 + TypeScript + Three.js',
      col: C.cyan,
      bullets: [
        '• Firebase Hosting CDN (dist/) with CSP-friendly security headers',
        '• WebGL 3D Starfield + dual-layer shaders + 2D Indic overlay projection',
        '• Pure client linear algebra in src/lib/math.ts (8/8 unit tests passing)',
        '• Zero API keys or tokens ever bundled into browser JS',
      ],
    },
    {
      tag: 'SECURE SERVER PROXY',
      title: 'Express / Cloud Functions v2 (asia-south1)',
      col: C.amber,
      bullets: [
        '• Firebase Hosting /api/** rewrite to 2nd-gen Node 22 Cloud Function',
        '• Secrets injected strictly via Cloud Secret Manager (PARAM2_API_KEY)',
        '• SHA-256 disk/memory cache + corpus exact-match short-circuit',
        '• Input length/batch guards, SSRF allowlist, 60 req/min rate limit, scrypt admin auth',
      ],
    },
    {
      tag: 'MODEL & CORPUS LAYER',
      title: 'BharatGen Param 2 Embedding',
      col: C.emerald,
      bullets: [
        '• Endpoint: api-3cf4b59f.bharatgen.com/v1/embeddings',
        '• Model: bharatgenai/Param2-Embedding-1.4B (alias param2-embedding)',
        '• Graceful offline precomputed mode (123 Float32 vectors) when key unset',
        '• Honest HTTP 503 setup guidance for unseen queries if key missing',
      ],
    },
  ];

  cols.forEach((c, i) => {
    const x = 0.6 + i * 4.12;
    s.addShape(pptx.ShapeType.rect, {
      x,
      y: 1.52,
      w: 3.88,
      h: 4.1,
      fill: { color: C.surfaceDark },
      line: { color: C.borderDark, width: 1 },
    });
    s.addShape(pptx.ShapeType.rect, {
      x,
      y: 1.52,
      w: 3.88,
      h: 0.08,
      fill: { color: c.col },
      line: { width: 0 },
    });
    s.addText(c.tag, {
      x: x + 0.22,
      y: 1.75,
      w: 3.44,
      h: 0.24,
      fontFace: 'Consolas',
      fontSize: 9.5,
      bold: true,
      color: c.col,
    });
    s.addText(c.title, {
      x: x + 0.22,
      y: 2.05,
      w: 3.44,
      h: 0.55,
      fontFace: 'Segoe UI',
      fontSize: 15,
      bold: true,
      color: C.textWhite,
    });
    s.addText(c.bullets.join('\n\n'), {
      x: x + 0.22,
      y: 2.72,
      w: 3.44,
      h: 2.72,
      fontFace: 'Segoe UI',
      fontSize: 11.2,
      color: 'CBD5E1',
      lineSpacingMultiple: 1.18,
    });
    if (i < 2) {
      s.addText('⇄', {
        x: x + 3.85,
        y: 3.2,
        w: 0.3,
        h: 0.4,
        fontFace: 'Segoe UI',
        fontSize: 20,
        bold: true,
        color: C.amber,
        align: 'center',
      });
    }
  });

  // Verification Strip
  s.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 5.85,
    w: 12.13,
    h: 0.88,
    fill: { color: '0D1626' },
    line: { color: C.cyan, width: 1 },
  });
  s.addText('PRODUCTION VERIFICATION GATES PASSED', {
    x: 0.85,
    y: 5.95,
    w: 11.6,
    h: 0.25,
    fontFace: 'Consolas',
    fontSize: 10,
    bold: true,
    color: C.cyan,
  });
  s.addText(
    '✓  8/8 unit tests (node:test)    ✓  TypeScript strict lint (root + functions/)    ✓  Vite production build    ✓  Headless Chromium verification (0 console errors)    ✓  Full secret scan clean',
    {
      x: 0.85,
      y: 6.26,
      w: 11.6,
      h: 0.36,
      fontFace: 'Segoe UI',
      fontSize: 11.8,
      color: C.textWhite,
    },
  );

  addFooter(s, 9, true);
  s.addNotes(
    'Our deployment architecture enforces strict server-side credential isolation. The React and Three.js frontend runs as static assets on Firebase Hosting, while all live embedding calls route through /api/embed to our Node 22 Cloud Functions v2 proxy in asia-south1 using Google Cloud Secret Manager. Both local Express and Firebase Cloud Functions validate inputs, cache vectors via SHA-256, and fail cleanly with HTTP 503 guidance if unconfigured.',
  );
}

// ============================================================================
// SLIDE 10: INDIA IMPACT (LIGHT CONTRAST SLIDE)
// ============================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.bgLight };
  addSlideHeader(
    s,
    '10 · India Impact',
    'Empowering Multilingual Digital Public Infrastructure at 16× Lower Footprint',
    C.teal,
    false,
  );

  const impacts = [
    {
      col: C.amber,
      metric: '488 MB / 1M',
      title: 'Edge & District-Scale Search',
      desc: 'Param 2 Matryoshka 128-d vectors fit 1 million multilingual civic documents in under 500 MB RAM—enabling fast semantic search on modest municipal servers.',
    },
    {
      col: C.blue,
      metric: '22 Scripts',
      title: 'Inclusive Governance & Citizen Access',
      desc: 'Citizens querying in Santali, Manipuri, Assamese, Kashmiri, Malayalam, or Tamil connect directly to unified national knowledge bases without English translation barriers.',
    },
    {
      col: C.emerald,
      metric: 'Zero Hallucination',
      title: 'Deterministic, Auditable Retrieval',
      desc: 'Unlike generative chatbots that paraphrase or invent policy facts, Param 2 embedding retrieval surfaces exact primary-source documents with verifiable cosine confidence.',
    },
    {
      col: C.rose,
      metric: 'Open Benchmark',
      title: 'Accelerating Low-Resource Linguistic Audits',
      desc: 'Transparently surfaces "Awaiting Validation" gaps and outlier Z-scores so linguistic communities can prioritize corpus validation where Param 2 needs coverage.',
    },
  ];

  impacts.forEach((imp, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 0.6 + col * 6.2;
    const y = 1.55 + row * 2.52;
    s.addShape(pptx.ShapeType.rect, {
      x,
      y,
      w: 5.93,
      h: 2.3,
      fill: { color: C.surfaceLight },
      line: { color: C.borderLight, width: 1 },
    });
    s.addShape(pptx.ShapeType.rect, {
      x,
      y,
      w: 5.93,
      h: 0.08,
      fill: { color: imp.col },
      line: { width: 0 },
    });
    s.addText(imp.metric, {
      x: x + 0.25,
      y: y + 0.25,
      w: 5.4,
      h: 0.42,
      fontFace: 'Consolas',
      fontSize: 21,
      bold: true,
      color: imp.col,
    });
    s.addText(imp.title, {
      x: x + 0.25,
      y: y + 0.72,
      w: 5.4,
      h: 0.36,
      fontFace: 'Segoe UI',
      fontSize: 15.5,
      bold: true,
      color: C.textDark,
    });
    s.addText(imp.desc, {
      x: x + 0.25,
      y: y + 1.14,
      w: 5.4,
      h: 1.0,
      fontFace: 'Segoe UI',
      fontSize: 11.8,
      color: C.textMutedLight,
      lineSpacingMultiple: 1.22,
    });
  });

  addFooter(s, 10, false);
  s.addNotes(
    'At national scale, India’s digital public infrastructure serves hundreds of millions across 22 scheduled languages. Using Param 2 at 128 Matryoshka dimensions makes sovereign, hallucination-free semantic search feasible at a 16x smaller memory footprint, while Semantic Atlas gives engineers and linguists clear diagnostics to strengthen underserved scripts.',
  );
}

// ============================================================================
// SLIDE 11: DEMONSTRATION (LIVE SIMILARITY + CLUSTERS + MATRYOSHKA SCREENSHOTS)
// ============================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.bgDark };
  addSlideHeader(
    s,
    '11 · Demonstration',
    'Verified Live Product Walkthrough: Similarity Matrix, Matryoshka & Clusters',
    C.amber,
    true,
  );

  // 3 Clean Real Screenshots side by side with clear captions
  const shots = [
    {
      path: IMG_SIMILARITY,
      title: '1. Cross-Script Cosine Matrix',
      cap: 'Hindi (S2) ↔ Tamil (S3) scores cos 0.9549 vs unrelated Astronomy (S5) at 0.420.',
      col: C.amber,
    },
    {
      path: IMG_MATRYOSHKA,
      title: '2. Matryoshka Compression Lab',
      cap: 'Interactive 2048-d to 128-d fidelity & 1M-vector RAM analyzer.',
      col: C.cyan,
    },
    {
      path: IMG_CLUSTERS,
      title: '3. Unsupervised Cluster Explorer',
      cap: 'Real-time K-means++ (0.5553 Silhouette), DBSCAN & HDBSCAN explorer.',
      col: C.emerald,
    },
  ];

  shots.forEach((sh, i) => {
    const x = 0.6 + i * 4.12;
    s.addShape(pptx.ShapeType.rect, {
      x,
      y: 1.5,
      w: 3.88,
      h: 4.55,
      fill: { color: C.surfaceDark },
      line: { color: C.borderDark, width: 1 },
    });
    s.addImage({
      path: sh.path,
      x: x + 0.12,
      y: 1.62,
      w: 3.64,
      h: 2.28,
    });
    s.addShape(pptx.ShapeType.rect, {
      x: x + 0.12,
      y: 4.08,
      w: 0.9,
      h: 0.05,
      fill: { color: sh.col },
      line: { width: 0 },
    });
    s.addText(sh.title, {
      x: x + 0.15,
      y: 4.25,
      w: 3.58,
      h: 0.42,
      fontFace: 'Segoe UI',
      fontSize: 14.5,
      bold: true,
      color: C.textWhite,
    });
    s.addText(sh.cap, {
      x: x + 0.15,
      y: 4.74,
      w: 3.58,
      h: 1.15,
      fontFace: 'Segoe UI',
      fontSize: 11.5,
      color: 'CBD5E1',
      lineSpacingMultiple: 1.2,
    });
  });

  // Live Flow Summary Strip
  s.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 6.22,
    w: 12.13,
    h: 0.6,
    fill: { color: C.surfaceDark },
    line: { color: C.borderDark, width: 1 },
  });
  s.addText(
    'End-to-End Tested Flows:  Probe Thought → 3D Focus  ·  Language Bridge → 3D Connections  ·  Matrix Heatmap  ·  22-Language Dataset Audit  ·  Mobile (390px) Verified',
    {
      x: 0.8,
      y: 6.36,
      w: 11.73,
      h: 0.34,
      fontFace: 'Segoe UI',
      fontSize: 11.5,
      bold: true,
      color: C.amberBright,
      align: 'center',
    },
  );

  addFooter(s, 11, true);
  s.addNotes(
    'During live demonstration, we step through three real views captured in headless Chromium: first, the 5x5 Cosine Similarity Matrix where Hindi and Tamil education sentences align at 0.9549 while Astronomy separates cleanly at 0.420; second, the Matryoshka Lab verifying storage vs Pearson fidelity; and third, the Cluster Explorer grouping all 10 semantic domains cleanly without labels.',
  );
}

// ============================================================================
// SLIDE 12: THE VISION (CLOSING ROADMAP SLIDE)
// ============================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.bgDark };
  addSlideHeader(
    s,
    '12 · The Vision',
    'Roadmap: From Observatory Prototype to Bharat’s Open Semantic Atlas',
    C.amberBright,
    true,
  );

  const phases = [
    {
      phase: 'PHASE 1 · COMPLETE',
      title: 'Production Observatory & Param 2 Audit',
      col: C.emerald,
      points: [
        '✓ 123-sample corpus across all 22 Scheduled Languages + English',
        '✓ Full 3D UMAP/PCA WebGL stage, Language Bridge & Experiment Lab',
        '✓ Secure Node & Firebase Functions v2 backend proxy architecture',
      ],
    },
    {
      phase: 'PHASE 2 · COMMUNITY VALIDATION',
      title: 'Close the 8-Language Validation Gap',
      col: C.amber,
      points: [
        '→ Partner with native speakers to validate Bodo, Dogri, Kashmiri, Konkani, Maithili, Manipuri, Santali & Sindhi',
        '→ Expand benchmarks to FLORES-200 & real government/agricultural documents (10k–100k vectors)',
      ],
    },
    {
      phase: 'PHASE 3 · ECOSYSTEM SCALE',
      title: 'Federated Open Knowledge Atlas',
      col: C.cyan,
      points: [
        '→ WebGPU + 128-d quantized index streaming for instant mobile exploration',
        '→ Public dataset submissions evaluated via standardized Param 2 retrieval leaderboards',
      ],
    },
  ];

  phases.forEach((ph, idx) => {
    const x = 0.6 + idx * 4.12;
    s.addShape(pptx.ShapeType.rect, {
      x,
      y: 1.52,
      w: 3.88,
      h: 3.55,
      fill: { color: C.surfaceDark },
      line: { color: ph.col, width: 1.1 },
    });
    s.addText(ph.phase, {
      x: x + 0.22,
      y: 1.72,
      w: 3.44,
      h: 0.26,
      fontFace: 'Consolas',
      fontSize: 9.5,
      bold: true,
      color: ph.col,
    });
    s.addText(ph.title, {
      x: x + 0.22,
      y: 2.05,
      w: 3.44,
      h: 0.62,
      fontFace: 'Segoe UI',
      fontSize: 15.5,
      bold: true,
      color: C.textWhite,
    });
    s.addText(ph.points.join('\n\n'), {
      x: x + 0.22,
      y: 2.8,
      w: 3.44,
      h: 2.05,
      fontFace: 'Segoe UI',
      fontSize: 11.2,
      color: 'CBD5E1',
      lineSpacingMultiple: 1.18,
    });
  });

  // Closing Hero Quote Strip
  s.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 5.32,
    w: 12.13,
    h: 1.4,
    fill: { color: '0D1526' },
    line: { color: C.amber, width: 1.4 },
  });
  s.addText('22 languages. Countless meanings. One semantic universe.', {
    x: 0.85,
    y: 5.5,
    w: 11.6,
    h: 0.5,
    fontFace: 'Segoe UI',
    fontSize: 22,
    bold: true,
    color: C.amberBright,
    align: 'center',
  });
  s.addText(
    'Semantic Atlas  ·  Powered strictly by BharatGen Param 2 Embedding (bharatgenai/Param2-Embedding-1.4B)',
    {
      x: 0.85,
      y: 6.1,
      w: 11.6,
      h: 0.35,
      fontFace: 'Consolas',
      fontSize: 11,
      color: C.cyan,
      align: 'center',
    },
  );

  addFooter(s, 12, true);
  s.addNotes(
    'Phase 1 proves that BharatGen Param 2 unifies meaning across scripts with extraordinary fidelity and zero generative AI crutches. Next, we invite native linguistic communities to benchmark the remaining 8 scheduled languages awaiting validation and scale Semantic Atlas into a living civic knowledge map for all of India. Thank you.',
  );
}

async function run() {
  fs.mkdirSync(path.dirname(OUT_PUBLIC), { recursive: true });
  await pptx.writeFile({ fileName: OUT_PUBLIC });
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  fs.copyFileSync(OUT_PUBLIC, OUT_ARTIFACT);
  console.log(`Generated 12-slide presentation at:\n  - ${OUT_PUBLIC}\n  - ${OUT_ARTIFACT}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
