import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  CurvedGalleryWebGLRenderer,
  type LoadedImageAsset,
  type ShaderFrameState,
} from './preloaderShader';
import './preloader.css';

/**
 * Configurable preloader settings: adjust brand text, hero target image,
 * background color, and animation stage timings (ms) below.
 */
export const PRELOADER_CONFIG = {
  brandText: 'ARKA 3D DESIGN',
  finalHeroFile: 'WhatsApp Image 2026-11-30 at 1.06.55 AM (1).jpeg',
  backgroundColorHex: '#F5F5F0',
  backgroundColorRgb: [245 / 255, 245 / 255, 240 / 255] as const,
  timings: {
    brandExitStartMs: 1000,
    brandHideMs: 1475,
    carouselStartMs: 1440,
    carouselDurationMs: 2020,
    spreadStartMs: 2950,
    spreadDurationMs: 550,
    unfoldStartMs: 3500,
    unfoldDurationMs: 1250,
    fadeOutStartMs: 4750,
    fadeOutDurationMs: 450,
  },
} as const;

const PRELOADER_MODULES = import.meta.glob<string>(
  '../../preloader/*.{avif,gif,jpg,jpeg,png,webp}',
  { eager: true, query: '?url', import: 'default' },
);

interface DiscoveredAsset {
  path: string;
  url: string;
}

const DISCOVERED_ASSETS: DiscoveredAsset[] = Object.entries(PRELOADER_MODULES)
  .map(([path, url]) => ({ path, url }))
  .sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));

const HERO_ASSET =
  DISCOVERED_ASSETS.find((item) => item.path.endsWith(PRELOADER_CONFIG.finalHeroFile)) ??
  DISCOVERED_ASSETS[DISCOVERED_ASSETS.length - 1];

const GALLERY_ASSETS = HERO_ASSET
  ? DISCOVERED_ASSETS.filter((item) => item !== HERO_ASSET)
  : [];

const ORDERED_ASSETS: DiscoveredAsset[] = HERO_ASSET
  ? [...GALLERY_ASSETS, HERO_ASSET]
  : [];

const HERO_ASSET_INDEX = Math.max(0, ORDERED_ASSETS.length - 1);

function buildStripAssetIndices(): number[] {
  if (ORDERED_ASSETS.length === 0) return [];
  if (GALLERY_ASSETS.length === 0) return [0];

  const galleryCount = GALLERY_ASSETS.length;
  const minLeadingCards = 8;
  const leading: number[] = [];
  const totalLeading = Math.max(galleryCount, minLeadingCards);
  for (let i = 0; i < totalLeading; i++) {
    leading.push(i % galleryCount);
  }
  // Balance right side with a trailing gallery plate while decelerating onto hero
  return [...leading, HERO_ASSET_INDEX, 0];
}

const STRIP_ASSET_INDICES = buildStripAssetIndices();
const HERO_SLOT_INDEX = Math.max(
  0,
  STRIP_ASSET_INDICES.length - (GALLERY_ASSETS.length > 0 ? 2 : 1),
);
const WORDMARK_CHARS = Array.from(PRELOADER_CONFIG.brandText);

type WordState = 'entering' | 'exiting' | 'hidden';

export interface PreloaderProps {
  onComplete?: () => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeInOutQuart(t: number): number {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

function loadImageElement(url: string, priority: 'high' | 'auto'): Promise<LoadedImageAsset> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    let settled = false;
    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      if (err) {
        reject(err);
        return;
      }
      const w = image.naturalWidth || 1600;
      const h = image.naturalHeight || 900;
      resolve({ url, image, aspect: w / Math.max(h, 1) });
    };

    image.decoding = 'async';
    image.fetchPriority = priority;
    image.onload = () => {
      if (typeof image.decode === 'function') {
        void image.decode().then(() => finish(), () => finish());
      } else {
        finish();
      }
    };
    image.onerror = () => finish(new Error(`Failed to load preloader image: ${url}`));
    image.src = url;

    if (image.complete && image.naturalWidth > 0) {
      finish();
    }
  });
}

function computeShaderFrame(elapsedMs: number): ShaderFrameState {
  const { timings, backgroundColorRgb } = PRELOADER_CONFIG;

  const apertureT = clamp((elapsedMs - timings.carouselStartMs) / 400, 0, 1);
  const aperture = easeOutCubic(apertureT);

  const scrollT = clamp(
    (elapsedMs - timings.carouselStartMs) / timings.carouselDurationMs,
    0,
    1,
  );
  const scrollEased = 1 - Math.pow(1 - scrollT, 2.35);
  const scrollIndex = scrollEased * HERO_SLOT_INDEX;

  const spreadT = clamp(
    (elapsedMs - timings.spreadStartMs) / timings.spreadDurationMs,
    0,
    1,
  );
  const spreadEased = easeInOutCubic(spreadT);
  const sideSpread = spreadEased * 1.18;
  const heroWidthBoost = spreadEased;

  const q = clamp((elapsedMs - timings.unfoldStartMs) / timings.unfoldDurationMs, 0, 1);
  const expandX = easeInOutCubic(q);
  const expandY = easeInOutQuart(clamp(q * 1.02, 0, 1));
  const curveFactor = 1 - easeOutCubic(clamp(q / 0.88, 0, 1));
  const bendStrength = 1 - easeOutCubic(q);

  const waveActive = 1 - clamp(q / 0.94, 0, 1);
  const waveAmp =
    q > 0 && q < 0.94
      ? 0.085 * Math.sin(q * Math.PI * 2.6) * Math.exp(-1.5 * q) * waveActive
      : 0;
  const wavePhase = q * 6.8;

  return {
    scrollIndex,
    aperture,
    bendStrength,
    curveFactor,
    expandX,
    expandY,
    waveAmp,
    wavePhase,
    sideSpread,
    heroWidthBoost,
    bgColor: backgroundColorRgb,
  };
}

function buildFallbackClipPath(state: ShaderFrameState, screenAspect: number): string {
  if (state.aperture <= 0.001) {
    return 'M 0 0.5 L 1 0.5 L 1 0.5 L 0 0.5 Z';
  }
  if (state.expandY >= 0.998 && Math.abs(state.waveAmp) < 0.0005) {
    return 'M 0 0 L 1 0 L 1 1 L 0 1 Z';
  }

  const isPortrait = clamp((1.15 - screenAspect) / 0.65, 0, 1);
  const baseCenterH = 0.245 + (0.18 - 0.245) * isPortrait;
  const baseEdgeH = 0.415 + (0.305 - 0.415) * isPortrait;

  const samples = 16;
  const topPts: string[] = [];
  const botPts: string[] = [];

  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const nx = u * 2 - 1;
    const ax = Math.min(Math.abs(nx), 1);
    const arch = 0.5 * (ax * ax + (1 - Math.cos(ax * 1.38)));
    const curvedHalfH =
      (baseCenterH + (baseEdgeH - baseCenterH) * arch * state.curveFactor) * state.aperture;
    const baseHalfH = curvedHalfH + (1.02 - curvedHalfH) * state.expandY;

    const waveMask = 0.42 + 0.58 * Math.cos(ax * 1.12);
    const waveTop = state.waveAmp * Math.sin(nx * 4.1 - state.wavePhase) * waveMask;
    const waveBot = -state.waveAmp * Math.sin(nx * 4.1 - state.wavePhase + 0.55) * waveMask;

    const topNdc = clamp(baseHalfH + waveTop, 0, 1);
    const botNdc = clamp(-baseHalfH + waveBot, -1, 0);

    const svgTopY = (0.5 - topNdc * 0.5).toFixed(4);
    const svgBotY = (0.5 - botNdc * 0.5).toFixed(4);
    const svgX = u.toFixed(4);

    topPts.push(`${i === 0 ? 'M' : 'L'} ${svgX} ${svgTopY}`);
    botPts.unshift(`L ${svgX} ${svgBotY}`);
  }

  return `${topPts.join(' ')} ${botPts.join(' ')} Z`;
}

export function Preloader({ onComplete }: PreloaderProps) {
  const [mounted, setMounted] = useState(Boolean(HERO_ASSET));
  const [wordState, setWordState] = useState<WordState>('entering');
  const [isExiting, setIsExiting] = useState(false);
  const [useFallback, setUseFallback] = useState(false);
  const [fallbackState, setFallbackState] = useState<ShaderFrameState>(() =>
    computeShaderFrame(0),
  );
  const [viewportAspect, setViewportAspect] = useState(() =>
    typeof window !== 'undefined'
      ? window.innerWidth / Math.max(window.innerHeight, 1)
      : 16 / 9,
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const clipPathRef = useRef<SVGPathElement | null>(null);
  const rendererRef = useRef<CurvedGalleryWebGLRenderer | null>(null);
  const lastFrameRef = useRef<ShaderFrameState>(computeShaderFrame(0));
  const loadedAssetsRef = useRef<Map<number, LoadedImageAsset>>(new Map());
  const uploadedIndicesRef = useRef<Set<number>>(new Set());
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Preload all local images from preloader/ on mount
  useEffect(() => {
    if (!mounted) return;
    let active = true;
    ORDERED_ASSETS.forEach((asset, index) => {
      const priority = index === HERO_ASSET_INDEX ? 'high' : 'auto';
      void loadImageElement(asset.url, priority)
        .then((loaded) => {
          if (!active) return;
          loadedAssetsRef.current.set(index, loaded);
        })
        .catch((err: unknown) => {
          console.error(err);
        });
    });
    return () => {
      active = false;
    };
  }, [mounted]);

  // Initialize WebGL renderer (or gracefully switch to SVG clipPath fallback)
  useEffect(() => {
    if (!mounted) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: CurvedGalleryWebGLRenderer | null = null;
    try {
      renderer = new CurvedGalleryWebGLRenderer(canvas);
      renderer.setSlotCount(ORDERED_ASSETS.length);
      renderer.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
      rendererRef.current = renderer;
      uploadedIndicesRef.current.clear();
      setUseFallback(false);
    } catch {
      rendererRef.current = null;
      setUseFallback(true);
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      rendererRef.current = null;
      setUseFallback(true);
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    return () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      if (renderer) {
        renderer.dispose();
      }
      rendererRef.current = null;
      uploadedIndicesRef.current.clear();
    };
  }, [mounted]);

  // Keep viewport aspect & WebGL buffer synced on resize while active
  useEffect(() => {
    if (!mounted) return;
    const updateSize = () => {
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      setViewportAspect(w / h);
      if (rendererRef.current) {
        rendererRef.current.resize(w, h, window.devicePixelRatio || 1);
        rendererRef.current.render(
          lastFrameRef.current,
          HERO_SLOT_INDEX,
          STRIP_ASSET_INDICES,
        );
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize, { passive: true });
    return () => window.removeEventListener('resize', updateSize);
  }, [mounted]);

  // Main intro preloader timeline (0s - ~5.2s), dissolving cleanly into the existing site
  useEffect(() => {
    if (!HERO_ASSET) {
      setMounted(false);
      onCompleteRef.current?.();
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setWordState('hidden');
      setIsExiting(true);
      const timer = window.setTimeout(() => {
        setMounted(false);
        onCompleteRef.current?.();
      }, 200);
      return () => window.clearTimeout(timer);
    }

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    let rafId = 0;
    let unmountTimer = 0;
    let cancelled = false;
    let exitStarted = false;
    let currentWordState: WordState = 'entering';

    const startPerf = performance.now();
    const { timings } = PRELOADER_CONFIG;

    const unlockScroll = () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };

    const beginDissolveExit = () => {
      if (exitStarted) return;
      exitStarted = true;
      unlockScroll();
      setIsExiting(true);
      unmountTimer = window.setTimeout(() => {
        if (cancelled) return;
        setMounted(false);
        onCompleteRef.current?.();
      }, timings.fadeOutDurationMs);
    };

    const uploadNextPendingAsset = () => {
      const renderer = rendererRef.current;
      if (!renderer) return;
      if (
        !uploadedIndicesRef.current.has(HERO_ASSET_INDEX) &&
        loadedAssetsRef.current.has(HERO_ASSET_INDEX)
      ) {
        const asset = loadedAssetsRef.current.get(HERO_ASSET_INDEX);
        if (asset) {
          renderer.uploadAsset(HERO_ASSET_INDEX, asset, true);
          uploadedIndicesRef.current.add(HERO_ASSET_INDEX);
          return;
        }
      }
      for (let i = 0; i < ORDERED_ASSETS.length; i++) {
        if (!uploadedIndicesRef.current.has(i) && loadedAssetsRef.current.has(i)) {
          const asset = loadedAssetsRef.current.get(i);
          if (asset) {
            renderer.uploadAsset(i, asset, i === HERO_ASSET_INDEX);
            uploadedIndicesRef.current.add(i);
            return;
          }
        }
      }
    };

    const uploadAllLoadedNow = () => {
      const renderer = rendererRef.current;
      if (!renderer) return;
      for (let i = 0; i < ORDERED_ASSETS.length; i++) {
        if (!uploadedIndicesRef.current.has(i) && loadedAssetsRef.current.has(i)) {
          const asset = loadedAssetsRef.current.get(i);
          if (asset) {
            renderer.uploadAsset(i, asset, i === HERO_ASSET_INDEX);
            uploadedIndicesRef.current.add(i);
          }
        }
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        beginDissolveExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const tick = (now: number) => {
      if (cancelled || exitStarted) return;

      const elapsed = now - startPerf;

      if (elapsed < timings.carouselStartMs) {
        uploadNextPendingAsset();
      } else {
        uploadAllLoadedNow();
      }

      const nextWordState: WordState =
        elapsed < timings.brandExitStartMs
          ? 'entering'
          : elapsed < timings.brandHideMs
            ? 'exiting'
            : 'hidden';

      if (nextWordState !== currentWordState) {
        currentWordState = nextWordState;
        setWordState(nextWordState);
      }

      const frame = computeShaderFrame(elapsed);
      lastFrameRef.current = frame;

      if (rendererRef.current) {
        rendererRef.current.render(frame, HERO_SLOT_INDEX, STRIP_ASSET_INDICES);
      } else {
        setFallbackState(frame);
        if (clipPathRef.current) {
          const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
          clipPathRef.current.setAttribute('d', buildFallbackClipPath(frame, aspect));
        }
      }

      if (elapsed >= timings.fadeOutStartMs) {
        beginDissolveExit();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(unmountTimer);
      window.removeEventListener('keydown', onKeyDown);
      unlockScroll();
    };
  }, []);

  if (!mounted || !HERO_ASSET) {
    return null;
  }

  const rootStyle = {
    '--preloader-bg': PRELOADER_CONFIG.backgroundColorHex,
    '--preloader-fade-out-ms': `${PRELOADER_CONFIG.timings.fadeOutDurationMs}ms`,
  } as CSSProperties;

  const isPortrait = viewportAspect < 1.12;
  const fallbackBaseW = isPortrait ? 56 : 34;
  const fallbackGap = isPortrait ? 3.25 : 2.4;
  const fallbackPitch = fallbackBaseW + fallbackGap;
  const fallbackLockedW = isPortrait ? 72 : 52;

  return (
    <div
      className={`arka-preloader${isExiting ? ' is-exiting' : ''}`}
      style={rootStyle}
      role={isExiting ? undefined : 'dialog'}
      aria-modal={isExiting ? undefined : true}
      aria-hidden={isExiting || undefined}
      aria-label="ARKA 3D DESIGN studio introduction"
    >
      {/* WebGL concave curved gallery shader stage */}
      {!useFallback && (
        <canvas ref={canvasRef} className="arka-preloader__canvas" aria-hidden="true" />
      )}

      {/* SVG clip-path + CSS fallback when WebGL is unavailable */}
      {useFallback && (
        <div className="arka-preloader__fallback-stage" aria-hidden="true">
          <svg width="0" height="0" style={{ position: 'absolute' }} focusable="false">
            <defs>
              <clipPath id="arka-preloader-concave-clip" clipPathUnits="objectBoundingBox">
                <path
                  ref={clipPathRef}
                  d={buildFallbackClipPath(fallbackState, viewportAspect)}
                />
              </clipPath>
            </defs>
          </svg>
          <div className="arka-preloader__fallback-mask">
            <div className="arka-preloader__fallback-track">
              {STRIP_ASSET_INDICES.map((assetIndex, slotIndex) => {
                const asset = ORDERED_ASSETS[assetIndex];
                if (!asset) return null;
                const isHeroSlot = slotIndex === HERO_SLOT_INDEX;
                let offsetPct = (slotIndex - fallbackState.scrollIndex) * fallbackPitch;
                if (!isHeroSlot && fallbackState.sideSpread > 0) {
                  offsetPct +=
                    (slotIndex < HERO_SLOT_INDEX ? -1 : 1) * fallbackState.sideSpread * 50;
                }
                const widthPct = isHeroSlot
                  ? fallbackBaseW +
                    (fallbackLockedW - fallbackBaseW) * fallbackState.heroWidthBoost +
                    (100 - fallbackLockedW) * fallbackState.expandX
                  : fallbackBaseW;
                return (
                  <div
                    key={`${slotIndex}-${asset.path}`}
                    className="arka-preloader__fallback-card"
                    style={{
                      width: `${widthPct}vw`,
                      height: '100%',
                      transform: `translate3d(calc(-50% + ${offsetPct}vw), 0, 0)`,
                      zIndex: isHeroSlot ? 2 : 1,
                    }}
                  >
                    <img src={asset.url} alt="" decoding="async" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Stage 1: Centered staggered wordmark reveal (0s - 1.5s) */}
      <div className="arka-preloader__brand-stage" aria-hidden={wordState === 'hidden'}>
        <p className={`arka-preloader__wordmark is-${wordState}`}>
          {WORDMARK_CHARS.map((char, index) => (
            <span className="arka-preloader__char-mask" key={index}>
              <span
                className="arka-preloader__char"
                style={
                  {
                    '--enter-delay': `${index * 24 + 40}ms`,
                    '--exit-delay': `${(WORDMARK_CHARS.length - 1 - index) * 18}ms`,
                  } as CSSProperties
                }
              >
                {char === ' ' ? '\u00A0' : char}
              </span>
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}
