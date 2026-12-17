import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type {
  HydratedCorpusSample,
  PointSizeMode,
  ProjectionMode,
  SubjectDomain,
} from '../types/atlas';
import { getLanguageMeta } from '../lib/languages';
import { findNearestNeighbours } from '../lib/math';

export interface UniverseCanvasHandle {
  resetView: () => void;
  focusSample: (sampleId: string) => void;
  focusSubject: (subject: SubjectDomain | 'all') => void;
  zoomBy: (factor: number) => void;
}

interface SemanticUniverseCanvasProps {
  samples: HydratedCorpusSample[];
  selectedSampleId: string | null;
  highlightedIds: Set<string>;
  bridgeSourceId: string | null;
  bridgeTargetIds: string[];
  filteredIds: Set<string> | null;
  projectionMode: ProjectionMode;
  pointSizeMode: PointSizeMode;
  showEdges: boolean;
  showLabels: boolean;
  autoOrbit: boolean;
  reducedMotion: boolean;
  onSelectSample: (sample: HydratedCorpusSample) => void;
  onRendererReady: () => void;
}

interface HoverPreview {
  sample: HydratedCorpusSample;
  x: number;
  y: number;
}

// Pre-allocated scratch helpers (zero GC inside render loop)
const _targetCamPos = new THREE.Vector3();
const _targetControlsTarget = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _colorScratch = new THREE.Color();
const _projScratch = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const SemanticUniverseCanvas = forwardRef<
  UniverseCanvasHandle,
  SemanticUniverseCanvasProps
>(function SemanticUniverseCanvas(
  {
    samples,
    selectedSampleId,
    highlightedIds,
    bridgeSourceId,
    bridgeTargetIds,
    filteredIds,
    projectionMode,
    pointSizeMode,
    showEdges,
    showLabels,
    autoOrbit,
    reducedMotion,
    onSelectSample,
    onRendererReady,
  },
  ref,
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelLayerRef = useRef<HTMLDivElement | null>(null);
  const labelElRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [hoverPreview, setHoverPreview] = useState<HoverPreview | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Sync latest props into refs so WebGL mount runs strictly once
  const samplesRef = useRef(samples);
  const selectedIdRef = useRef(selectedSampleId);
  const highlightedIdsRef = useRef(highlightedIds);
  const bridgeSourceRef = useRef(bridgeSourceId);
  const bridgeTargetsRef = useRef(bridgeTargetIds);
  const filteredIdsRef = useRef(filteredIds);
  const projectionModeRef = useRef(projectionMode);
  const pointSizeModeRef = useRef(pointSizeMode);
  const showEdgesRef = useRef(showEdges);
  const showLabelsRef = useRef(showLabels);
  const autoOrbitRef = useRef(autoOrbit);
  const reducedMotionRef = useRef(reducedMotion);
  const onSelectSampleRef = useRef(onSelectSample);
  const onRendererReadyRef = useRef(onRendererReady);

  samplesRef.current = samples;
  selectedIdRef.current = selectedSampleId;
  highlightedIdsRef.current = highlightedIds;
  bridgeSourceRef.current = bridgeSourceId;
  bridgeTargetsRef.current = bridgeTargetIds;
  filteredIdsRef.current = filteredIds;
  projectionModeRef.current = projectionMode;
  pointSizeModeRef.current = pointSizeMode;
  showEdgesRef.current = showEdges;
  showLabelsRef.current = showLabels;
  autoOrbitRef.current = autoOrbit;
  reducedMotionRef.current = reducedMotion;
  onSelectSampleRef.current = onSelectSample;
  onRendererReadyRef.current = onRendererReady;

  // Choose up to 14 key landmark nodes for crisp 3D-projected native script labels
  const landmarkSamples = useMemo(() => {
    const picked: HydratedCorpusSample[] = [];
    const usedIds = new Set<string>();

    const pushIfNew = (s: HydratedCorpusSample | undefined) => {
      if (s && !usedIds.has(s.id)) {
        usedIds.add(s.id);
        picked.push(s);
      }
    };

    if (selectedSampleId) {
      pushIfNew(samples.find((s) => s.id === selectedSampleId));
    }
    if (bridgeSourceId) {
      pushIfNew(samples.find((s) => s.id === bridgeSourceId));
    }
    for (const tid of bridgeTargetIds.slice(0, 6)) {
      pushIfNew(samples.find((s) => s.id === tid));
    }
    const liveThought = samples.find((s) => s.isLiveUserThought);
    pushIfNew(liveThought);

    // One representative dense sample per cluster / subject domain
    const seenSubject = new Set<string>();
    const pool = filteredIds
      ? samples.filter((s) => filteredIds.has(s.id))
      : samples;

    const sortedPool = [...pool].sort((a, b) => b.localDensity - a.localDensity);
    for (const s of sortedPool) {
      if (picked.length >= 14) break;
      if (!seenSubject.has(s.subject)) {
        seenSubject.add(s.subject);
        pushIfNew(s);
      }
    }
    if (picked.length < 10) {
      for (const s of sortedPool) {
        if (picked.length >= 12) break;
        pushIfNew(s);
      }
    }
    return picked;
  }, [samples, selectedSampleId, bridgeSourceId, bridgeTargetIds, filteredIds]);

  const landmarkRef = useRef(landmarkSamples);
  landmarkRef.current = landmarkSamples;

  const sceneCtrlRef = useRef<{
    rebuildData: () => void;
    updateVisualStates: () => void;
    resetView: () => void;
    focusSample: (id: string) => void;
    focusSubject: (subject: SubjectDomain | 'all') => void;
    zoomBy: (factor: number) => void;
  } | null>(null);

  useImperativeHandle(ref, () => ({
    resetView: () => sceneCtrlRef.current?.resetView(),
    focusSample: (id: string) => sceneCtrlRef.current?.focusSample(id),
    focusSubject: (subj: SubjectDomain | 'all') => sceneCtrlRef.current?.focusSubject(subj),
    zoomBy: (factor: number) => sceneCtrlRef.current?.zoomBy(factor),
  }));

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('WebGL rendering context could not be initialized in this browser.');
      onRendererReadyRef.current();
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x06070b, 1);

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06070b);
    scene.fog = new THREE.FogExp2(0x06070b, 0.0085);

    // Closer, fuller observatory framing (~75% viewport presence)
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 400);
    const defaultCamPos = new THREE.Vector3(0, 5.2, 16.5);
    const defaultTarget = new THREE.Vector3(0, 0, 0);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3.5;
    controls.maxDistance = 65;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.95;
    controls.panSpeed = 0.75;
    controls.autoRotateSpeed = 0.42;

    // ------------------------------------------------------------------------
    // 1. Deep Starfield (uniform 3D Fibonacci sphere)
    // ------------------------------------------------------------------------
    const bgCount = 1600;
    const bgPos = new Float32Array(bgCount * 3);
    const bgSizes = new Float32Array(bgCount);
    for (let i = 0; i < bgCount; i++) {
      const u = 1 - (2 * i + 1) / bgCount;
      const theta = i * 2.399963229728653;
      const r = 36 + ((i * 29) % 68);
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      bgPos[i * 3] = r * s * Math.cos(theta);
      bgPos[i * 3 + 1] = r * u;
      bgPos[i * 3 + 2] = r * s * Math.sin(theta);
      bgSizes[i] = 1.2 + ((i * 7) % 10) * 0.2;
    }
    const bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute('position', new THREE.BufferAttribute(bgPos, 3));
    bgGeo.setAttribute('aSize', new THREE.BufferAttribute(bgSizes, 1));

    const bgMat = new THREE.ShaderMaterial({
      uniforms: {
        uPixelRatio: { value: renderer.getPixelRatio() },
      },
      vertexShader: `
        attribute float aSize;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * uPixelRatio * (115.0 / max(10.0, -mv.z));
          vAlpha = clamp(1.0 - (-mv.z / 135.0), 0.08, 0.34);
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float falloff = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(0.65, 0.78, 0.94, falloff * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const bgStars = new THREE.Points(bgGeo, bgMat);
    scene.add(bgStars);

    // ------------------------------------------------------------------------
    // 2. Astrolabe Meridian Rings & Coordinate Frame
    // ------------------------------------------------------------------------
    const frameGroup = new THREE.Group();
    const ringMat = new THREE.LineBasicMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.35,
    });
    for (const radius of [8, 15, 22]) {
      const segs = 112;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
      }
      const ringGeo = new THREE.BufferGeometry().setFromPoints(pts);
      frameGroup.add(new THREE.LineLoop(ringGeo, ringMat));
    }
    // Subtle tilted ecliptic ring
    const eclipticPts: THREE.Vector3[] = [];
    for (let i = 0; i < 112; i++) {
      const a = (i / 112) * Math.PI * 2;
      eclipticPts.push(new THREE.Vector3(Math.cos(a) * 18, Math.sin(a) * 4.2, Math.sin(a) * 17.5));
    }
    const eclipticMat = new THREE.LineBasicMaterial({
      color: 0xe5a93c,
      transparent: true,
      opacity: 0.14,
    });
    frameGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(eclipticPts), eclipticMat));

    const axisMat = new THREE.LineBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.16,
    });
    const axisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-24, 0, 0),
      new THREE.Vector3(24, 0, 0),
      new THREE.Vector3(0, -16, 0),
      new THREE.Vector3(0, 16, 0),
      new THREE.Vector3(0, 0, -24),
      new THREE.Vector3(0, 0, 24),
    ]);
    frameGroup.add(new THREE.LineSegments(axisGeo, axisMat));
    scene.add(frameGroup);

    // ------------------------------------------------------------------------
    // 3. Soft Volumetric Cluster Nebula Auras
    // ------------------------------------------------------------------------
    const nebulaGeo = new THREE.BufferGeometry();
    const nebulaMat = new THREE.ShaderMaterial({
      uniforms: {
        uPixelRatio: { value: renderer.getPixelRatio() },
      },
      vertexShader: `
        attribute float aSize;
        attribute vec3 aColor;
        uniform float uPixelRatio;
        varying vec3 vColor;
        void main() {
          vColor = aColor;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(aSize * uPixelRatio * (320.0 / max(8.0, -mv.z)), 40.0, 210.0);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = pow(smoothstep(0.5, 0.0, d), 2.2);
          gl_FragColor = vec4(vColor, glow * 0.09);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const clusterNebulae = new THREE.Points(nebulaGeo, nebulaMat);
    scene.add(clusterNebulae);

    // ------------------------------------------------------------------------
    // 4. Luminous Semantic Corpus Stars + Constellation Filaments
    // ------------------------------------------------------------------------
    const pointsGeo = new THREE.BufferGeometry();
    const pointsMat = new THREE.ShaderMaterial({
      uniforms: {
        uPixelRatio: { value: renderer.getPixelRatio() },
        uTime: { value: 0 },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aAlpha;
        attribute float aHighlight;
        attribute vec3 aColor;
        uniform float uPixelRatio;
        uniform float uTime;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vHighlight;
        void main() {
          vColor = aColor;
          vAlpha = aAlpha;
          vHighlight = aHighlight;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float pulse = 1.0 + aHighlight * 0.16 * sin(uTime * 2.8);
          float distScale = 235.0 / max(6.5, -mv.z);
          gl_PointSize = clamp(aSize * pulse * uPixelRatio * distScale, 9.0, 48.0);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        varying float vHighlight;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float core = smoothstep(0.20, 0.03, d);
          float corona = smoothstep(0.42, 0.10, d);
          float outer = smoothstep(0.50, 0.22, d);
          vec3 finalCol = mix(vColor, vec3(0.98, 0.99, 1.0), core * (0.55 + vHighlight * 0.3));
          float alpha = max(core * 0.98, max(corona * 0.55, outer * 0.22)) * vAlpha;
          gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 1.0));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const corpusPoints = new THREE.Points(pointsGeo, pointsMat);
    scene.add(corpusPoints);

    const baseEdgeGeo = new THREE.BufferGeometry();
    const baseEdgeMat = new THREE.LineBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });
    const baseEdges = new THREE.LineSegments(baseEdgeGeo, baseEdgeMat);
    scene.add(baseEdges);

    const activeEdgeGeo = new THREE.BufferGeometry();
    const activeEdgeMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const activeEdges = new THREE.LineSegments(activeEdgeGeo, activeEdgeMat);
    scene.add(activeEdges);

    const beaconGeo = new THREE.RingGeometry(0.52, 0.66, 48);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0xe5a93c,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const selectionBeacon = new THREE.Mesh(beaconGeo, beaconMat);
    selectionBeacon.visible = false;
    scene.add(selectionBeacon);

    const liveBeaconGeo = new THREE.RingGeometry(0.68, 0.84, 48);
    const liveBeaconMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const liveBeacon = new THREE.Mesh(liveBeaconGeo, liveBeaconMat);
    liveBeacon.visible = false;
    scene.add(liveBeacon);

    // ------------------------------------------------------------------------
    // Data Arrays & Coordinate Interpolation
    // ------------------------------------------------------------------------
    let currentPositions = new Float32Array(0);
    let targetPositions = new Float32Array(0);
    let idToIndex = new Map<string, number>();
    let baseEdgePairs: Array<[number, number]> = [];
    let cameraAnimating = false;

    function getSampleCoord(s: HydratedCorpusSample): THREE.Vector3 {
      const p = projectionModeRef.current === 'umap3d' ? s.umap3d : s.pca3d;
      // Scale manifold coordinates slightly outward for spacious observatory presence
      return new THREE.Vector3(p.x * 1.18, p.y * 1.18, p.z * 1.18);
    }

    function rebuildClusterNebulae(list: HydratedCorpusSample[]) {
      const centroids = new Map<number, { sx: number; sy: number; sz: number; count: number; color: string }>();
      for (const s of list) {
        const pt = getSampleCoord(s);
        const cid = s.clusterKmeans;
        const prev = centroids.get(cid);
        if (prev) {
          prev.sx += pt.x;
          prev.sy += pt.y;
          prev.sz += pt.z;
          prev.count += 1;
        } else {
          centroids.set(cid, {
            sx: pt.x,
            sy: pt.y,
            sz: pt.z,
            count: 1,
            color: cid % 2 === 0 ? '#60A5FA' : '#E5A93C',
          });
        }
      }
      const cList = Array.from(centroids.values());
      const pos = new Float32Array(cList.length * 3);
      const col = new Float32Array(cList.length * 3);
      const siz = new Float32Array(cList.length);
      cList.forEach((c, idx) => {
        pos[idx * 3] = c.sx / c.count;
        pos[idx * 3 + 1] = c.sy / c.count;
        pos[idx * 3 + 2] = c.sz / c.count;
        _colorScratch.set(c.color);
        col[idx * 3] = _colorScratch.r;
        col[idx * 3 + 1] = _colorScratch.g;
        col[idx * 3 + 2] = _colorScratch.b;
        siz[idx] = 4.2 + Math.min(3.5, c.count * 0.16);
      });
      nebulaGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      nebulaGeo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
      nebulaGeo.setAttribute('aSize', new THREE.BufferAttribute(siz, 1));
    }

    function rebuildData() {
      const list = samplesRef.current;
      const n = list.length;
      idToIndex = new Map();
      const prevLen = currentPositions.length / 3;

      const nextCurrent = new Float32Array(n * 3);
      const nextTarget = new Float32Array(n * 3);
      const colors = new Float32Array(n * 3);
      const sizes = new Float32Array(n);
      const alphas = new Float32Array(n);
      const highlights = new Float32Array(n);

      for (let i = 0; i < n; i++) {
        const s = list[i];
        idToIndex.set(s.id, i);
        const target = getSampleCoord(s);
        nextTarget[i * 3] = target.x;
        nextTarget[i * 3 + 1] = target.y;
        nextTarget[i * 3 + 2] = target.z;

        if (i < prevLen) {
          nextCurrent[i * 3] = currentPositions[i * 3];
          nextCurrent[i * 3 + 1] = currentPositions[i * 3 + 1];
          nextCurrent[i * 3 + 2] = currentPositions[i * 3 + 2];
        } else {
          nextCurrent[i * 3] = target.x;
          nextCurrent[i * 3 + 1] = target.y + (s.isLiveUserThought && !reducedMotionRef.current ? 8 : 0);
          nextCurrent[i * 3 + 2] = target.z;
        }

        const langMeta = getLanguageMeta(s.language);
        _colorScratch.set(s.isLiveUserThought ? '#E5A93C' : langMeta.color);
        colors[i * 3] = _colorScratch.r;
        colors[i * 3 + 1] = _colorScratch.g;
        colors[i * 3 + 2] = _colorScratch.b;

        sizes[i] = 2.6;
        alphas[i] = 1.0;
        highlights[i] = 0.0;
      }

      currentPositions = nextCurrent;
      targetPositions = nextTarget;

      pointsGeo.setAttribute('position', new THREE.BufferAttribute(currentPositions, 3));
      pointsGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
      pointsGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      pointsGeo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
      pointsGeo.setAttribute('aHighlight', new THREE.BufferAttribute(highlights, 1));
      pointsGeo.computeBoundingSphere();

      rebuildClusterNebulae(list);

      // Top-2 nearest semantic neighbour pairs
      baseEdgePairs = [];
      const seenPairs = new Set<string>();
      for (let i = 0; i < n; i++) {
        const matches = findNearestNeighbours(list[i].vector, list, 2, i);
        for (const m of matches) {
          const a = Math.min(i, m.index);
          const b = Math.max(i, m.index);
          const key = `${a}-${b}`;
          if (!seenPairs.has(key) && m.cosineSimilarity > 0.65) {
            seenPairs.add(key);
            baseEdgePairs.push([a, b]);
          }
        }
      }

      updateVisualStates();
    }

    function updateVisualStates() {
      const list = samplesRef.current;
      const n = list.length;
      if (n === 0) return;

      const sizeAttr = pointsGeo.getAttribute('aSize') as THREE.BufferAttribute;
      const alphaAttr = pointsGeo.getAttribute('aAlpha') as THREE.BufferAttribute;
      const hlAttr = pointsGeo.getAttribute('aHighlight') as THREE.BufferAttribute;
      const colorAttr = pointsGeo.getAttribute('aColor') as THREE.BufferAttribute;
      if (!sizeAttr || !alphaAttr || !hlAttr || !colorAttr) return;

      const selId = selectedIdRef.current;
      const hlSet = highlightedIdsRef.current;
      const filterSet = filteredIdsRef.current;
      const sizeMode = pointSizeModeRef.current;

      for (let i = 0; i < n; i++) {
        const s = list[i];
        const pt = getSampleCoord(s);
        targetPositions[i * 3] = pt.x;
        targetPositions[i * 3 + 1] = pt.y;
        targetPositions[i * 3 + 2] = pt.z;

        const isSelected = s.id === selId;
        const isHighlighted = hlSet.has(s.id);
        const isVisible = filterSet === null || filterSet.has(s.id) || isSelected || isHighlighted;

        let baseSize = 2.65;
        if (sizeMode === 'density') {
          baseSize = 2.1 + s.localDensity * 1.9;
        } else if (sizeMode === 'centrality') {
          const distFromCenter = Math.hypot(pt.x, pt.y, pt.z) / 20;
          baseSize = 2.2 + (1 - Math.min(1, distFromCenter)) * 1.8;
        }

        if (s.isLiveUserThought) baseSize *= 1.45;
        if (isSelected) baseSize *= 1.5;
        else if (isHighlighted) baseSize *= 1.25;

        sizeAttr.setX(i, baseSize);
        alphaAttr.setX(i, isVisible ? (isSelected || isHighlighted ? 1.0 : 0.94) : 0.14);
        hlAttr.setX(i, isSelected || s.isLiveUserThought ? 1.0 : isHighlighted ? 0.55 : 0.0);

        const langMeta = getLanguageMeta(s.language);
        _colorScratch.set(s.isLiveUserThought ? '#E5A93C' : langMeta.color);
        colorAttr.setXYZ(i, _colorScratch.r, _colorScratch.g, _colorScratch.b);
      }

      sizeAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;
      hlAttr.needsUpdate = true;
      colorAttr.needsUpdate = true;

      rebuildClusterNebulae(list);

      const activePairs: Array<{ a: number; b: number; colA: string; colB: string }> = [];
      if (bridgeSourceRef.current && idToIndex.has(bridgeSourceRef.current)) {
        const srcIdx = idToIndex.get(bridgeSourceRef.current)!;
        for (const tid of bridgeTargetsRef.current) {
          if (idToIndex.has(tid)) {
            const dstIdx = idToIndex.get(tid)!;
            activePairs.push({
              a: srcIdx,
              b: dstIdx,
              colA: '#E5A93C',
              colB: '#60A5FA',
            });
          }
        }
      } else if (selId && idToIndex.has(selId)) {
        const srcIdx = idToIndex.get(selId)!;
        const matches = findNearestNeighbours(list[srcIdx].vector, list, 6, srcIdx);
        for (const m of matches) {
          activePairs.push({
            a: srcIdx,
            b: m.index,
            colA: '#E5A93C',
            colB: getLanguageMeta(m.item.language).color,
          });
        }
      }

      const activePos = new Float32Array(activePairs.length * 6);
      const activeCols = new Float32Array(activePairs.length * 6);
      for (let e = 0; e < activePairs.length; e++) {
        const { a, b, colA, colB } = activePairs[e];
        activePos[e * 6] = currentPositions[a * 3];
        activePos[e * 6 + 1] = currentPositions[a * 3 + 1];
        activePos[e * 6 + 2] = currentPositions[a * 3 + 2];
        activePos[e * 6 + 3] = currentPositions[b * 3];
        activePos[e * 6 + 4] = currentPositions[b * 3 + 1];
        activePos[e * 6 + 5] = currentPositions[b * 3 + 2];

        _colorScratch.set(colA);
        activeCols[e * 6] = _colorScratch.r;
        activeCols[e * 6 + 1] = _colorScratch.g;
        activeCols[e * 6 + 2] = _colorScratch.b;

        _colorScratch.set(colB);
        activeCols[e * 6 + 3] = _colorScratch.r;
        activeCols[e * 6 + 4] = _colorScratch.g;
        activeCols[e * 6 + 5] = _colorScratch.b;
      }
      activeEdgeGeo.setAttribute('position', new THREE.BufferAttribute(activePos, 3));
      activeEdgeGeo.setAttribute('color', new THREE.BufferAttribute(activeCols, 3));
      activeEdgeGeo.computeBoundingSphere();

      baseEdges.visible = showEdgesRef.current;
      const basePos = new Float32Array(baseEdgePairs.length * 6);
      for (let e = 0; e < baseEdgePairs.length; e++) {
        const [a, b] = baseEdgePairs[e];
        basePos[e * 6] = currentPositions[a * 3];
        basePos[e * 6 + 1] = currentPositions[a * 3 + 1];
        basePos[e * 6 + 2] = currentPositions[a * 3 + 2];
        basePos[e * 6 + 3] = currentPositions[b * 3];
        basePos[e * 6 + 4] = currentPositions[b * 3 + 1];
        basePos[e * 6 + 5] = currentPositions[b * 3 + 2];
      }
      baseEdgeGeo.setAttribute('position', new THREE.BufferAttribute(basePos, 3));
      baseEdgeGeo.computeBoundingSphere();

      if (selId && idToIndex.has(selId)) {
        const idx = idToIndex.get(selId)!;
        selectionBeacon.position.set(
          currentPositions[idx * 3],
          currentPositions[idx * 3 + 1],
          currentPositions[idx * 3 + 2],
        );
        selectionBeacon.visible = true;
      } else {
        selectionBeacon.visible = false;
      }

      const liveIdx = list.findIndex((s) => s.isLiveUserThought);
      if (liveIdx >= 0) {
        liveBeacon.position.set(
          currentPositions[liveIdx * 3],
          currentPositions[liveIdx * 3 + 1],
          currentPositions[liveIdx * 3 + 2],
        );
        liveBeacon.visible = true;
      } else {
        liveBeacon.visible = false;
      }
    }

    function resetView() {
      _targetCamPos.copy(defaultCamPos);
      _targetControlsTarget.copy(defaultTarget);
      cameraAnimating = true;
    }

    function focusSample(id: string) {
      const idx = idToIndex.get(id);
      if (idx === undefined) return;
      const sx = targetPositions[idx * 3];
      const sy = targetPositions[idx * 3 + 1];
      const sz = targetPositions[idx * 3 + 2];
      _targetControlsTarget.set(sx, sy, sz);
      const offsetDir = camera.position.clone().sub(controls.target).normalize();
      if (offsetDir.lengthSq() < 0.01) offsetDir.set(0, 0.25, 1).normalize();
      _targetCamPos.set(sx, sy, sz).addScaledVector(offsetDir, 8.8);
      cameraAnimating = true;
    }

    function focusSubject(subject: SubjectDomain | 'all') {
      if (subject === 'all') {
        resetView();
        return;
      }
      const list = samplesRef.current;
      let sx = 0;
      let sy = 0;
      let sz = 0;
      let count = 0;
      for (let i = 0; i < list.length; i++) {
        if (list[i].subject === subject) {
          sx += targetPositions[i * 3];
          sy += targetPositions[i * 3 + 1];
          sz += targetPositions[i * 3 + 2];
          count += 1;
        }
      }
      if (count === 0) return;
      sx /= count;
      sy /= count;
      sz /= count;
      _targetControlsTarget.set(sx, sy, sz);
      const offsetDir = camera.position.clone().sub(controls.target).normalize();
      if (offsetDir.lengthSq() < 0.01) offsetDir.set(0.15, 0.3, 1).normalize();
      _targetCamPos.set(sx, sy, sz).addScaledVector(offsetDir, 10.5);
      cameraAnimating = true;
    }

    function zoomBy(factor: number) {
      const offset = camera.position.clone().sub(controls.target);
      offset.multiplyScalar(factor);
      const len = offset.length();
      if (len >= controls.minDistance && len <= controls.maxDistance) {
        camera.position.copy(controls.target).add(offset);
      }
    }

    sceneCtrlRef.current = {
      rebuildData,
      updateVisualStates,
      resetView,
      focusSample,
      focusSubject,
      zoomBy,
    };

    const onControlStart = () => {
      cameraAnimating = false;
    };
    controls.addEventListener('start', onControlStart);

    // ------------------------------------------------------------------------
    // Pointer Raycasting
    // ------------------------------------------------------------------------
    let lastHoverTime = 0;
    let pointerDownPos = { x: 0, y: 0 };

    function updateRaycaster(clientX: number, clientY: number) {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, camera);
      _raycaster.params.Points.threshold = 1.05;
      return _raycaster.intersectObject(corpusPoints, false);
    }

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;

      const hits = updateRaycaster(e.clientX, e.clientY);
      if (hits.length > 0 && hits[0].index !== undefined) {
        const sample = samplesRef.current[hits[0].index];
        if (sample) {
          renderer.domElement.style.cursor = 'pointer';
          setHoverPreview({ sample, x: e.clientX, y: e.clientY });
          return;
        }
      }
      renderer.domElement.style.cursor = 'grab';
      setHoverPreview(null);
    };

    const onClick = (e: MouseEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 6) return;
      const hits = updateRaycaster(e.clientX, e.clientY);
      if (hits.length > 0 && hits[0].index !== undefined) {
        const sample = samplesRef.current[hits[0].index];
        if (sample) {
          onSelectSampleRef.current(sample);
        }
      }
    };

    const onDoubleClick = (e: MouseEvent) => {
      const hits = updateRaycaster(e.clientX, e.clientY);
      if (hits.length > 0 && hits[0].index !== undefined) {
        const sample = samplesRef.current[hits[0].index];
        if (sample) {
          onSelectSampleRef.current(sample);
          focusSample(sample.id);
        }
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('click', onClick);
    domEl.addEventListener('dblclick', onDoubleClick);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    domEl.addEventListener('webglcontextlost', onContextLost);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    rebuildData();
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    onRendererReadyRef.current();

    // Update 3D-to-2D projected DOM script labels directly (zero React re-render)
    function updateProjectedLabels() {
      const layer = labelLayerRef.current;
      if (!layer || !container) return;
      if (!showLabelsRef.current) {
        layer.style.display = 'none';
        return;
      }
      layer.style.display = 'block';
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const landmarks = landmarkRef.current;
      const placedBoxes: Array<{ x: number; y: number }> = [];

      for (let k = 0; k < landmarks.length; k++) {
        const el = labelElRefs.current[k];
        if (!el) continue;
        const idx = idToIndex.get(landmarks[k].id);
        if (idx === undefined) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        _projScratch.set(
          currentPositions[idx * 3],
          currentPositions[idx * 3 + 1],
          currentPositions[idx * 3 + 2],
        );
        _projScratch.project(camera);

        if (_projScratch.z < -1 || _projScratch.z > 1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const sx = (_projScratch.x * 0.5 + 0.5) * w;
        const sy = (-_projScratch.y * 0.5 + 0.5) * h;

        // Avoid edges, HUD safe zones, and overlapping neighboring floating script labels
        const inBounds = sx > 70 && sx < w - 180 && sy > 84 && sy < h - 90;
        const hitsTopLeftHud = sx < 680 && sy < 175;
        const hitsBottomLeftHud = sx < 760 && sy > h - 120;
        const hitsRightRail = sx > w - 110;
        const overlaps = placedBoxes.some(
          (b) => Math.abs(b.x - sx) < 165 && Math.abs(b.y - sy) < 48,
        );
        if (!inBounds || hitsTopLeftHud || hitsBottomLeftHud || hitsRightRail || overlaps) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        placedBoxes.push({ x: sx, y: sy });
        el.style.transform = `translate3d(${Math.round(sx + 12)}px, ${Math.round(sy - 14)}px, 0)`;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      }
    }

    let frameId = 0;
    let disposed = false;
    let lastTickTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTickTime) / 1000);
      lastTickTime = now;

      const elapsed = now * 0.001;
      pointsMat.uniforms.uTime.value = elapsed;

      if (!reducedMotionRef.current) {
        bgStars.rotation.y += dt * 0.012;
      }

      controls.autoRotate =
        autoOrbitRef.current &&
        !reducedMotionRef.current &&
        !selectedIdRef.current &&
        !cameraAnimating &&
        !isSoftwareGl;

      let anyMoved = false;
      const posAttr = pointsGeo.getAttribute('position') as THREE.BufferAttribute | undefined;
      if (posAttr) {
        for (let i = 0; i < currentPositions.length; i++) {
          const cur = currentPositions[i];
          const tgt = targetPositions[i];
          if (Math.abs(tgt - cur) > 0.002) {
            currentPositions[i] = reducedMotionRef.current
              ? tgt
              : THREE.MathUtils.damp(cur, tgt, 5.5, dt);
            anyMoved = true;
          } else if (cur !== tgt) {
            currentPositions[i] = tgt;
            anyMoved = true;
          }
        }
        if (anyMoved) {
          posAttr.needsUpdate = true;
          updateVisualStates();
        }
      }

      if (cameraAnimating) {
        if (reducedMotionRef.current) {
          camera.position.copy(_targetCamPos);
          controls.target.copy(_targetControlsTarget);
          cameraAnimating = false;
        } else {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 5.2, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 5.2, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 5.2, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetControlsTarget.x, 5.2, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetControlsTarget.y, 5.2, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetControlsTarget.z, 5.2, dt);
          if (
            camera.position.distanceTo(_targetCamPos) < 0.05 &&
            controls.target.distanceTo(_targetControlsTarget) < 0.05
          ) {
            cameraAnimating = false;
          }
        }
      }

      if (selectionBeacon.visible) {
        selectionBeacon.quaternion.copy(camera.quaternion);
      }
      if (liveBeacon.visible) {
        liveBeacon.quaternion.copy(camera.quaternion);
      }

      controls.update();
      renderer.render(scene, camera);
      updateProjectedLabels();

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('click', onClick);
      domEl.removeEventListener('dblclick', onDoubleClick);
      domEl.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      bgGeo.dispose();
      bgMat.dispose();
      nebulaGeo.dispose();
      nebulaMat.dispose();
      pointsGeo.dispose();
      pointsMat.dispose();
      baseEdgeGeo.dispose();
      baseEdgeMat.dispose();
      activeEdgeGeo.dispose();
      activeEdgeMat.dispose();
      beaconGeo.dispose();
      beaconMat.dispose();
      liveBeaconGeo.dispose();
      liveBeaconMat.dispose();
      ringMat.dispose();
      eclipticMat.dispose();
      axisMat.dispose();
      axisGeo.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  useEffect(() => {
    sceneCtrlRef.current?.rebuildData();
  }, [samples]);

  useEffect(() => {
    sceneCtrlRef.current?.updateVisualStates();
  }, [
    selectedSampleId,
    highlightedIds,
    bridgeSourceId,
    bridgeTargetIds,
    filteredIds,
    projectionMode,
    pointSizeMode,
    showEdges,
  ]);

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#06070B] text-slate-300 p-8 text-center">
        <div className="max-w-md border-t border-white/15 pt-6">
          <h2 className="font-display text-xl font-semibold text-slate-100 mb-2">
            3D Viewport Unavailable
          </h2>
          <p className="text-sm text-slate-400">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div
        ref={mountRef}
        data-testid="semantic-universe-canvas"
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Live 3D-Projected Native Script Constellation Labels */}
      <div
        ref={labelLayerRef}
        className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
        aria-hidden={!showLabels}
      >
        {landmarkSamples.map((s, idx) => {
          const meta = getLanguageMeta(s.language);
          const isSelected = s.id === selectedSampleId || s.isLiveUserThought;
          const shortSnippet =
            s.text.length > 26 ? `${s.text.slice(0, 26)}…` : s.text;
          return (
            <button
              key={s.id}
              ref={(el) => {
                labelElRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => onSelectSample(s)}
              style={{ opacity: 0 }}
              className={`absolute top-0 left-0 text-left px-2 py-1 rounded border transition-opacity cursor-pointer ${
                isSelected
                  ? 'border-[#E5A93C] bg-[#06070B]/90 text-slate-50'
                  : 'border-white/10 bg-[#06070B]/80 text-slate-200 hover:border-white/30'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] leading-none text-slate-400">
                <span
                  className="w-1 h-3 shrink-0"
                  style={{ backgroundColor: meta.color }}
                />
                <span>{meta.name}</span>
                <span aria-hidden="true">·</span>
                <span>{s.subject}</span>
              </div>
              <div
                className={`mt-1 text-sm font-medium text-slate-100 whitespace-nowrap indic-text ${
                  meta.rtl ? 'rtl-script' : ''
                }`}
              >
                {shortSnippet}
              </div>
            </button>
          );
        })}
      </div>

      {/* Hover Star Preview */}
      {hoverPreview && (
        <div
          className="pointer-events-none fixed z-30 max-w-sm rounded-md border border-white/20 bg-[#0A0D14]/95 px-4 py-3 shadow-2xl"
          style={{
            left: Math.min(window.innerWidth - 360, hoverPreview.x + 16),
            top: Math.max(76, hoverPreview.y - 18),
          }}
        >
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1.5">
            <span
              className="w-1 h-3.5 shrink-0"
              style={{ backgroundColor: getLanguageMeta(hoverPreview.sample.language).color }}
            />
            <span className="font-semibold text-slate-100">
              {getLanguageMeta(hoverPreview.sample.language).name}
            </span>
            <span aria-hidden="true">·</span>
            <span>{hoverPreview.sample.subject}</span>
          </div>
          <p
            className={`text-base text-slate-100 line-clamp-2 indic-text ${
              getLanguageMeta(hoverPreview.sample.language).rtl ? 'rtl-script text-right' : ''
            }`}
          >
            {hoverPreview.sample.text}
          </p>
        </div>
      )}
    </div>
  );
});
