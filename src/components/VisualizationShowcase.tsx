import { useCallback, useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { SHOWCASE_PAIRS } from '../data/portfolio';
import { useReveal } from '../hooks/useReveal';

export function VisualizationShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [sliderPos, setSliderPos] = useState(52);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const { ref, visible } = useReveal(0.12);

  const activePair = SHOWCASE_PAIRS[activeIndex];

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.max(4, Math.min(96, Math.round(pct * 10) / 10)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSliderPos((prev) => Math.max(4, prev - 4));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSliderPos((prev) => Math.min(96, prev + 4));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setSliderPos(10);
    } else if (e.key === 'End') {
      e.preventDefault();
      setSliderPos(90);
    }
  };

  return (
    <section id="visualization" className="bg-[#FAF7F2] py-20 sm:py-28 lg:py-32">
      {/* Hidden SVG Architectural Sketch Edge Filter */}
      <svg className="sr-only" aria-hidden="true" width="0" height="0">
        <defs>
          <filter id="arka-sketch-filter" colorInterpolationFilters="sRGB">
            <feColorMatrix type="saturate" values="0" result="gray" />
            <feGaussianBlur in="gray" stdDeviation="0.45" result="smoothGray" />
            <feConvolveMatrix
              in="smoothGray"
              order="3"
              kernelMatrix="-1 -1 -1 -1 8.2 -1 -1 -1 -1"
              divisor="1"
              bias="0"
              preserveAlpha="true"
              result="edges"
            />
            <feComponentTransfer in="edges" result="sketchLines">
              <feFuncR type="table" tableValues="0.96 0.85 0.35 0.14" />
              <feFuncG type="table" tableValues="0.94 0.82 0.33 0.14" />
              <feFuncB type="table" tableValues="0.90 0.78 0.30 0.13" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>

      <div
        ref={ref}
        className={`reveal mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 ${visible ? 'is-visible' : ''}`}
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8D6D3B]">
              3D Visualization Showcase
            </p>
            <h2 className="mt-3 font-serif text-3xl leading-[1.15] font-medium text-[#1F1F1F] sm:text-4xl lg:text-[2.75rem]">
              See it before you build it.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#4A4742]">
              Drag across the frame to compare our architectural concept sketch and wireframe study
              against the finished photorealistic 3D interior visualization.
            </p>
          </div>

          {/* Room Preset Tabs */}
          <div
            role="tablist"
            aria-label="Select 3D visualization showcase space"
            className="flex flex-wrap gap-2"
          >
            {SHOWCASE_PAIRS.map((pair, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={pair.id}
                  role="tab"
                  aria-selected={selected}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-all ${
                    selected
                      ? 'bg-[#1F1F1F] text-[#FAF7F2]'
                      : 'border border-[#D9D0C1] bg-white text-[#4A4742] hover:border-[#B08D57] hover:text-[#1F1F1F]'
                  }`}
                >
                  {pair.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Comparison Frame */}
        <div className="mt-10 overflow-hidden rounded-3xl border border-[#E4DDD0] bg-white p-3 shadow-[0_24px_60px_-30px_rgba(31,31,31,0.22)] sm:p-4">
          <div
            ref={containerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative aspect-[16/10] w-full cursor-ew-resize select-none overflow-hidden rounded-2xl bg-[#EAE3D5] touch-none sm:aspect-[16/9]"
          >
            {/* AFTER: Full Photorealistic 3D Render */}
            <img
              src={activePair.renderImage}
              alt={`${activePair.alt} — photorealistic 3D render`}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />

            {/* BEFORE: Architectural Concept Sketch / Line Study clipped to sliderPos */}
            <div
              className="pointer-events-none absolute inset-0 overflow-hidden bg-[#F5F0E6]"
              style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
            >
              {/* Crisp edge-detected linework */}
              <img
                src={activePair.renderImage}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                draggable={false}
                crossOrigin="anonymous"
                style={{ filter: 'url(#arka-sketch-filter)' }}
                className="absolute inset-0 h-full w-full object-cover opacity-95"
              />
              {/* Subtle clay-model shading wash + blueprint drafting grid */}
              <img
                src={activePair.renderImage}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover opacity-20 grayscale contrast-125 mix-blend-multiply"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-35"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(141, 109, 59, 0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(141, 109, 59, 0.25) 1px, transparent 1px)',
                  backgroundSize: '48px 48px',
                }}
              />
              {/* Architectural Drafting Crosshairs */}
              <div
                aria-hidden="true"
                className="absolute inset-4 rounded-xl border border-dashed border-[#8D6D3B]/45"
              />
            </div>

            {/* Corner Labels */}
            <div className="pointer-events-none absolute top-4 left-4 z-10 rounded-full border border-[#1F1F1F]/20 bg-[#FAF7F2]/92 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1F1F1F] backdrop-blur-xs">
              01 · Concept Sketch &amp; Wireframe
            </div>
            <div className="pointer-events-none absolute top-4 right-4 z-10 rounded-full border border-white/25 bg-[#1F1F1F]/85 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FAF7F2] backdrop-blur-xs">
              02 · Photorealistic 3D Render
            </div>

            {/* Draggable Vertical Handle (Accessible Slider) */}
            <div
              role="slider"
              tabIndex={0}
              aria-label="Compare concept sketch and 3D render"
              aria-valuemin={4}
              aria-valuemax={96}
              aria-valuenow={Math.round(sliderPos)}
              onKeyDown={handleKeyDown}
              style={{ left: `${sliderPos}%` }}
              className="absolute inset-y-0 z-20 -translate-x-1/2 focus-visible:outline-none"
            >
              <div className="h-full w-0.5 bg-[#FAF7F2] shadow-[0_0_12px_rgba(31,31,31,0.55)]" />
              <div className="absolute top-1/2 left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#FAF7F2] bg-[#1F1F1F] text-[#E3C998] shadow-xl transition-transform hover:scale-105">
                <MoveHorizontal className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
          </div>

          {/* Caption & Technical Metadata Bar */}
          <div className="mt-4 flex flex-col justify-between gap-4 px-2 pb-2 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-serif text-xl font-medium text-[#1F1F1F]">
                {activePair.roomTitle}
              </h3>
              <p className="mt-1 text-sm text-[#5C5852]">{activePair.notes}</p>
            </div>
            <div className="flex flex-wrap gap-3 sm:shrink-0">
              {activePair.specs.map((spec) => (
                <div
                  key={spec.label}
                  className="rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2 text-left"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8D6D3B]">
                    {spec.label}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#1F1F1F]">{spec.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
