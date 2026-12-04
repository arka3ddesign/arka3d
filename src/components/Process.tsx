import { PROCESS_STEPS } from '../data/process';
import { useReveal } from '../hooks/useReveal';

export function Process() {
  const { ref, visible } = useReveal(0.1);

  return (
    <section id="process" className="border-t border-[#E4DDD0] bg-[#1F1F1F] py-20 text-[#FAF7F2] sm:py-28 lg:py-32">
      <div
        ref={ref}
        className={`reveal mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 ${visible ? 'is-visible' : ''}`}
      >
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#D6B884]">
            Our Design Process
          </p>
          <h2 className="mt-3 font-serif text-3xl leading-[1.15] font-medium text-[#FAF7F2] sm:text-4xl lg:text-[2.75rem]">
            Five structured steps from first sketch to keys in hand.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#CFC8BC]">
            Every milestone is documented visually and financially so you know exactly what happens
            next.
          </p>
        </div>

        {/* Desktop horizontal timeline / Mobile vertical timeline */}
        <div className="relative mt-14">
          {/* Connecting baseline on desktop */}
          <div
            aria-hidden="true"
            className="absolute top-6 right-8 left-8 hidden h-px bg-[#B08D57]/35 lg:block"
          />

          <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
            {PROCESS_STEPS.map((item) => (
              <li
                key={item.step}
                className="relative flex flex-col justify-between rounded-2xl border border-white/10 bg-[#262523] p-6 transition-colors duration-300 hover:border-[#B08D57]/60 lg:bg-transparent lg:p-0 lg:pt-0 lg:border-0"
              >
                <div>
                  <div className="flex items-center justify-between lg:block">
                    <span className="relative z-10 inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#B08D57] bg-[#1F1F1F] font-serif text-base font-medium text-[#E3C998]">
                      {item.step}
                    </span>
                    <span className="mt-0 inline-block rounded-full border border-white/15 px-3 py-1 text-[11px] font-medium tracking-wider text-[#B6C5B2] lg:mt-5">
                      {item.duration}
                    </span>
                  </div>

                  <h3 className="mt-5 font-serif text-xl font-medium text-[#FAF7F2]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#C9C2B6]">
                    {item.description}
                  </p>
                </div>

                <p className="mt-5 border-t border-white/10 pt-4 text-xs font-medium tracking-wide text-[#D6B884]">
                  Deliverable: {item.deliverable}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
