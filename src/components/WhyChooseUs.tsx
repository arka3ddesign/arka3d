import { Check } from 'lucide-react';
import { WHY_CHOOSE_POINTS } from '../data/process';
import { useReveal } from '../hooks/useReveal';

export function WhyChooseUs() {
  const { ref, visible } = useReveal(0.1);

  return (
    <section className="bg-[#F2ECE1]/70 py-20 sm:py-28 lg:py-32">
      <div
        ref={ref}
        className={`reveal mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 ${visible ? 'is-visible' : ''}`}
      >
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8D6D3B]">
              Why Choose Arka
            </p>
            <h2 className="mt-3 font-serif text-3xl leading-[1.15] font-medium text-[#1F1F1F] sm:text-4xl">
              Precision visualization meets dependable execution.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#4A4742]">
              We bridge the frustrating gap between dreamy Pinterest moodboards and practical,
              climate-ready interiors built cleanly on site.
            </p>
            <div className="mt-8 rounded-2xl border border-[#8A9A86]/45 bg-white p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4A5A46]">
                Our Promise
              </p>
              <p className="mt-2 font-serif text-xl leading-snug text-[#1F1F1F]">
                No hidden markups. No last-minute design compromises.
              </p>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:col-span-8">
            {WHY_CHOOSE_POINTS.map((point) => (
              <div
                key={point.number}
                className="rounded-2xl border border-[#E4DDD0] bg-[#FAF7F2] p-6 transition-colors duration-300 hover:border-[#B08D57]/65"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#8A9A86]/20 text-[#3F4E3C]">
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="font-serif text-sm text-[#8D6D3B]">{point.number}</span>
                </div>
                <h3 className="mt-4 font-serif text-xl font-medium text-[#1F1F1F]">
                  {point.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4A4742]">{point.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
