import { ArrowDownRight, ArrowRight } from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';

interface HeroProps {
  onBookClick: () => void;
  onWorkClick: () => void;
}

export function Hero({ onBookClick, onWorkClick }: HeroProps) {
  return (
    <section
      id="home"
      className="relative flex min-h-[100svh] items-end overflow-hidden bg-[#1F1F1F] pt-24 pb-14 text-[#FAF7F2] sm:pb-20 lg:pb-24"
    >
      {/* Full-screen architectural interior background */}
      <img
        src={SITE_CONFIG.heroImage}
        alt="Arka 3D Design living room visualization with warm timber finishes, generous windows, and soft natural light"
        fetchPriority="high"
        loading="eager"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-center scale-[1.01]"
      />

      {/* Architectural tonal scrim ensuring WCAG contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#181715]/90 via-[#181715]/52 to-[#181715]/30"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#181715]/75 via-[#181715]/30 to-transparent"
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="grid items-end gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="mb-4 inline-flex items-center gap-3 text-xs font-medium uppercase tracking-[0.26em] text-[#E3C998]">
              <span className="h-px w-8 bg-[#B08D57]" aria-hidden="true" />
              Kerala, India · {SITE_CONFIG.tagline}
            </p>

            <h1 className="font-serif text-4xl leading-[1.08] font-medium tracking-[-0.02em] text-[#FAF7F2] sm:text-5xl md:text-6xl lg:text-[4.25rem]">
              Spaces designed in 3D before they are built
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#E7E1D7] sm:text-lg">
              Arka 3D Design brings architectural clarity to luxury residential and commercial
              interiors across Kerala—letting you experience every finish, lighting mood, and
              modular detail in photorealistic 3D before site execution begins.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onBookClick}
                className="group inline-flex cursor-pointer items-center gap-3 rounded-full bg-[#FAF7F2] px-7 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#1F1F1F] shadow-lg transition-all duration-300 hover:bg-[#E7D8BD]"
              >
                Book Free Consultation
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={onWorkClick}
                className="group inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-[#FAF7F2]/55 bg-[#1F1F1F]/35 px-7 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF7F2] backdrop-blur-xs transition-all duration-300 hover:border-[#E3C998] hover:bg-[#FAF7F2]/12"
              >
                View Our Work
                <ArrowDownRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </button>
            </div>
          </div>

          <div className="hidden lg:col-span-4 lg:flex lg:justify-end">
            <div className="w-full max-w-xs border-l border-[#B08D57]/60 pl-6 text-sm text-[#E5DEC9]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D6B884]">
                Studio Approach
              </p>
              <ul className="mt-4 space-y-3 text-sm leading-snug">
                <li className="flex items-baseline justify-between border-b border-white/15 pb-2">
                  <span>01 · Consulting &amp; Space Plan</span>
                  <span className="text-xs text-[#D6B884]">Vastu Ready</span>
                </li>
                <li className="flex items-baseline justify-between border-b border-white/15 pb-2">
                  <span>02 · 4K 3D Visualization</span>
                  <span className="text-xs text-[#D6B884]">True Scale</span>
                </li>
                <li className="flex items-baseline justify-between pb-1">
                  <span>03 · Modular &amp; Turnkey</span>
                  <span className="text-xs text-[#D6B884]">End-to-End</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
