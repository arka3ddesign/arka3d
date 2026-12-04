import { SITE_CONFIG, STUDIO_STATS } from '../data/siteConfig';
import { useReveal } from '../hooks/useReveal';
import { useCountUp } from '../hooks/useCountUp';

function StatCard({
  value,
  suffix,
  label,
  active,
}: {
  value: number;
  suffix: string;
  label: string;
  active: boolean;
}) {
  const display = useCountUp(value, active);

  return (
    <div className="border-t border-[#D9D0C1] pt-5">
      <p className="font-serif text-3xl font-medium tracking-tight text-[#1F1F1F] sm:text-4xl">
        {display}
        <span className="text-[#8D6D3B]">{suffix}</span>
      </p>
      <p className="mt-1.5 text-sm text-[#5C5852]">{label}</p>
    </div>
  );
}

export function About() {
  const { ref, visible } = useReveal(0.15);

  return (
    <section id="about" className="bg-[#FAF7F2] py-20 sm:py-28 lg:py-32">
      <div
        ref={ref}
        className={`reveal mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 ${visible ? 'is-visible' : ''}`}
      >
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Editorial Architectural Image */}
          <div className="relative lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl bg-[#EAE2D3]">
              <img
                src={SITE_CONFIG.aboutImage}
                alt="Arka 3D Design living room visualization with a timber media wall and warm daylight"
                loading="lazy"
                decoding="async"
                className="aspect-[4/5] w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
              />
            </div>
            {/* Floating Studio Card */}
            <div className="mt-4 rounded-xl border border-[#E4DDD0] bg-white p-5 shadow-[0_14px_40px_-20px_rgba(31,31,31,0.18)] sm:absolute sm:right-6 sm:-bottom-6 sm:mt-0 sm:max-w-[260px]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8D6D3B]">
                8+ Years of Craft
              </p>
              <p className="mt-1.5 font-serif text-lg leading-snug text-[#1F1F1F]">
                Blending Kerala’s warm materiality with 3D spatial precision.
              </p>
            </div>
          </div>

          {/* Studio Story & Stats */}
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8D6D3B]">
              About Arka 3D Design
            </p>
            <h2 className="mt-3 font-serif text-3xl leading-[1.15] font-medium text-[#1F1F1F] sm:text-4xl lg:text-[2.75rem]">
              Calm, intentional architecture you can walk through before it exists.
            </h2>

            <div className="mt-6 space-y-4 text-base leading-relaxed text-[#4A4742]">
              <p>
                Founded in Kerala, Arka 3D Design was built around one simple conviction: designing
                a home or commercial space should feel inspiring—not stressful or unpredictable. Too
                many projects suffer from costly mid-site revisions because flat 2D drawings leave
                room proportions, natural light, and finish pairings open to guesswork.
              </p>
              <p>
                Our multidisciplinary studio pairs interior consulting and Vastu-mindful space
                planning with true-to-scale 3D visualization, modular kitchen and wardrobe
                engineering, and transparent turnkey execution. Whether you are building a
                courtyard villa in Kochi or launching a boutique workspace in Trivandrum, you see
                every texture and shadow in 3D before a single wall is finished.
              </p>
            </div>

            {/* Secondary Sage Ethos Tag */}
            <div className="mt-7 inline-flex items-center gap-3 rounded-full border border-[#8A9A86]/45 bg-[#8A9A86]/12 px-4 py-2 text-xs font-medium text-[#3D4B3A]">
              <span className="h-2 w-2 rounded-full bg-[#4A5A46]" aria-hidden="true" />
              Studio Mission: Zero-surprise interiors through 3D transparency &amp; climate-smart
              craft.
            </div>

            {/* Key Stats Counter (Placeholder Metrics) */}
            <div className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-8">
              {STUDIO_STATS.map((stat) => (
                <StatCard
                  key={stat.label}
                  value={stat.value}
                  suffix={stat.suffix}
                  label={stat.label}
                  active={visible}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
