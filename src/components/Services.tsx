import { Box, Building2, Compass, Home, KeyRound, LayoutGrid } from 'lucide-react';
import { SERVICES, type ServiceItem } from '../data/services';
import { useReveal } from '../hooks/useReveal';

const ICON_MAP: Record<ServiceItem['iconName'], typeof Compass> = {
  Compass,
  Box,
  LayoutGrid,
  Home,
  Building2,
  KeyRound,
};

export function Services() {
  const { ref, visible } = useReveal(0.1);

  return (
    <section id="services" className="border-y border-[#E4DDD0] bg-[#F2ECE1]/65 py-20 sm:py-28 lg:py-32">
      <div
        ref={ref}
        className={`reveal mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 ${visible ? 'is-visible' : ''}`}
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8D6D3B]">
              Our Capabilities
            </p>
            <h2 className="mt-3 font-serif text-3xl leading-[1.15] font-medium text-[#1F1F1F] sm:text-4xl lg:text-[2.75rem]">
              From spatial strategy and 3D renders to complete turnkey delivery.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#5C5852]">
            Engage us for standalone 3D visualization and modular design, or partner with our team
            for end-to-end residential and commercial execution across Kerala.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((service) => {
            const Icon = ICON_MAP[service.iconName];
            return (
              <article
                key={service.id}
                className="group flex flex-col justify-between rounded-2xl border border-[#E4DDD0] bg-[#FAF7F2] p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#B08D57]/70 hover:shadow-[0_18px_45px_-24px_rgba(31,31,31,0.22)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#E4DDD0] bg-white text-[#8D6D3B] transition-colors duration-300 group-hover:border-[#B08D57] group-hover:bg-[#1F1F1F] group-hover:text-[#E3C998]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-serif text-sm tracking-widest text-[#767168]">
                      {service.number}
                    </span>
                  </div>

                  <h3 className="mt-6 font-serif text-2xl font-medium text-[#1F1F1F]">
                    {service.title}
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-[#4A4742]">
                    {service.description}
                  </p>
                </div>

                <ul className="mt-6 space-y-2 border-t border-[#E4DDD0] pt-5">
                  {service.highlights.map((item) => (
                    <li key={item} className="flex items-center gap-2.5 text-xs font-medium text-[#4A5A46]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#8A9A86]" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
