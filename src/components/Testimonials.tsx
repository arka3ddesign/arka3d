import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react';
import { usePerspectivesData } from '../hooks/usePerspectivesData';
import { useReveal } from '../hooks/useReveal';

export function Testimonials() {
  const { perspectives, loading } = usePerspectivesData();
  const [current, setCurrent] = useState(0);
  const { ref, visible } = useReveal(0.12);

  useEffect(() => {
    if (perspectives.length > 0 && current >= perspectives.length) {
      setCurrent(0);
    }
  }, [perspectives.length, current]);

  const prev = () => {
    if (perspectives.length === 0) return;
    setCurrent((idx) => (idx - 1 + perspectives.length) % perspectives.length);
  };

  const next = () => {
    if (perspectives.length === 0) return;
    setCurrent((idx) => (idx + 1) % perspectives.length);
  };

  const active = perspectives.length > 0 ? perspectives[current % perspectives.length] : null;

  return (
    <section id="testimonials" className="border-t border-[#E4DDD0] bg-[#FAF7F2] py-20 sm:py-28 lg:py-32">
      <div
        ref={ref}
        className={`reveal mx-auto max-w-5xl px-4 sm:px-6 lg:px-10 ${visible ? 'is-visible' : ''}`}
      >
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8D6D3B]">
            Client Perspectives
          </p>
          <h2 className="mt-3 font-serif text-3xl leading-[1.15] font-medium text-[#1F1F1F] sm:text-4xl">
            Trusted by homeowners &amp; founders across Kerala.
          </h2>
        </div>

        <div
          aria-roledescription="carousel"
          aria-label="Client testimonials"
          className="relative mt-12 rounded-3xl border border-[#E4DDD0] bg-white p-8 shadow-[0_24px_60px_-34px_rgba(31,31,31,0.18)] sm:p-12"
        >
          {loading && !active ? (
            <div className="animate-pulse space-y-6" aria-label="Loading client perspectives">
              <div className="flex items-center justify-between">
                <div className="h-11 w-11 rounded-full bg-[#F2ECE1]" />
                <div className="h-4 w-24 rounded bg-[#F2ECE1]" />
              </div>
              <div className="space-y-3">
                <div className="h-6 w-full rounded bg-[#EAE2D3]" />
                <div className="h-6 w-11/12 rounded bg-[#EAE2D3]" />
                <div className="h-6 w-2/3 rounded bg-[#F2ECE1]" />
              </div>
              <div className="flex items-center justify-between border-t border-[#E4DDD0] pt-6">
                <div className="space-y-2">
                  <div className="h-4 w-36 rounded bg-[#EAE2D3]" />
                  <div className="h-3 w-48 rounded bg-[#F2ECE1]" />
                </div>
                <div className="h-10 w-28 rounded-full bg-[#F2ECE1]" />
              </div>
            </div>
          ) : (
            active && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#F2ECE1] text-[#8D6D3B]">
                    <Quote className="h-5 w-5" aria-hidden="true" />
                  </span>

                  {active.rating !== null && active.rating > 0 && (
                    <div
                      className="flex items-center gap-1 text-[#B08D57]"
                      aria-label={`${active.rating} out of 5 stars`}
                    >
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < (active.rating ?? 0) ? 'fill-current' : 'text-[#D9D0C1]'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                  )}
                </div>

                <blockquote
                  aria-live="polite"
                  className="mt-7 font-serif text-xl leading-relaxed text-[#1F1F1F] sm:text-2xl lg:text-[1.65rem]"
                >
                  “{active.quote}”
                </blockquote>

                <div className="mt-8 flex flex-col justify-between gap-6 border-t border-[#E4DDD0] pt-6 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3.5">
                    {active.photoUrl && (
                      <img
                        src={active.photoUrl}
                        alt={active.clientName}
                        loading="lazy"
                        decoding="async"
                        className="h-12 w-12 shrink-0 rounded-full border border-[#E4DDD0] object-cover"
                      />
                    )}
                    <div>
                      <p className="text-base font-semibold text-[#1F1F1F]">{active.clientName}</p>
                      <p className="mt-0.5 text-xs tracking-wide text-[#5C5852]">
                        {active.clientRoleOrLocation}
                      </p>
                    </div>
                  </div>

                  {perspectives.length > 1 && (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={prev}
                        aria-label="Previous testimonial"
                        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D9D0C1] text-[#1F1F1F] transition-colors hover:border-[#1F1F1F] hover:bg-[#FAF7F2]"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>

                      <div
                        className="flex items-center gap-2"
                        role="tablist"
                        aria-label="Choose testimonial"
                      >
                        {perspectives.map((item, idx) => (
                          <button
                            key={item.id}
                            role="tab"
                            aria-selected={idx === current}
                            aria-label={`Show review from ${item.clientName}`}
                            type="button"
                            onClick={() => setCurrent(idx)}
                            className={`h-2 cursor-pointer rounded-full transition-all ${
                              idx === current
                                ? 'w-7 bg-[#1F1F1F]'
                                : 'w-2 bg-[#D9D0C1] hover:bg-[#B08D57]'
                            }`}
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={next}
                        aria-label="Next testimonial"
                        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D9D0C1] text-[#1F1F1F] transition-colors hover:border-[#1F1F1F] hover:bg-[#FAF7F2]"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </>
            )
          )}
        </div>
      </div>
    </section>
  );
}
