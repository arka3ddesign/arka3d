import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { FAQS } from '../data/faq';
import { useReveal } from '../hooks/useReveal';

export function FAQ() {
  const [openId, setOpenId] = useState<string | null>(FAQS[0].id);
  const { ref, visible } = useReveal(0.1);

  return (
    <section id="faq" className="border-t border-[#E4DDD0] bg-[#FAF7F2] py-20 sm:py-28 lg:py-32">
      <div
        ref={ref}
        className={`reveal mx-auto max-w-4xl px-4 sm:px-6 lg:px-10 ${visible ? 'is-visible' : ''}`}
      >
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8D6D3B]">
            Frequently Asked Questions
          </p>
          <h2 className="mt-3 font-serif text-3xl leading-[1.15] font-medium text-[#1F1F1F] sm:text-4xl">
            Everything you might ask before starting.
          </h2>
        </div>

        <div className="mt-12 divide-y divide-[#E4DDD0] border-y border-[#E4DDD0]">
          {FAQS.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            const btnId = `faq-btn-${item.id}`;

            return (
              <div key={item.id} className="py-5">
                <h3>
                  <button
                    id={btnId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 text-left"
                  >
                    <span className="font-serif text-lg font-medium text-[#1F1F1F] sm:text-xl">
                      {item.question}
                    </span>
                    <span
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        isOpen
                          ? 'border-[#1F1F1F] bg-[#1F1F1F] text-[#FAF7F2]'
                          : 'border-[#D9D0C1] text-[#1F1F1F]'
                      }`}
                    >
                      {isOpen ? (
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                </h3>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  className={`grid transition-all duration-300 ease-out ${
                    isOpen ? 'mt-3 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="pr-10 text-sm leading-relaxed text-[#4A4742] sm:text-base">
                      {item.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
