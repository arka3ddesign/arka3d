import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { PORTFOLIO_CATEGORIES } from '../data/siteConfig';
import { usePortfolioData } from '../hooks/usePortfolioData';
import { useReveal } from '../hooks/useReveal';
import { trackSiteEvent } from '../lib/analytics';
import type { PublicPortfolioItem } from '../types/cms';

interface PortfolioProps {
  onRequestSimilar: (categoryLabel: string) => void;
}

export function Portfolio({ onRequestSimilar }: PortfolioProps) {
  const { projects, loading } = usePortfolioData();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const { ref, visible } = useReveal(0.08);

  const categories = useMemo(() => {
    const base: string[] = [...PORTFOLIO_CATEGORIES];
    if (projects.some((p) => p.category === 'Other') && !base.includes('Other')) {
      base.push('Other');
    }
    return base;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'All') return projects;
    if (selectedCategory === '3D Renders') {
      return projects.filter(
        (project) =>
          project.is3DRender ||
          project.category === '3D Render' ||
          project.category === '3D Renders',
      );
    }
    return projects.filter((project) => project.category === selectedCategory);
  }, [projects, selectedCategory]);

  const activeProject: PublicPortfolioItem | null =
    lightboxIndex !== null && filteredProjects[lightboxIndex]
      ? filteredProjects[lightboxIndex]
      : null;

  const activeGalleryImages = useMemo(() => {
    if (!activeProject) return [];
    return activeProject.galleryImages.length > 0
      ? activeProject.galleryImages
      : [activeProject.image];
  }, [activeProject]);

  useEffect(() => {
    setActiveImageIndex(0);
  }, [lightboxIndex, selectedCategory]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight' && filteredProjects.length > 1) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredProjects.length,
        );
      } else if (e.key === 'ArrowLeft' && filteredProjects.length > 1) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + filteredProjects.length) % filteredProjects.length,
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxIndex, filteredProjects.length]);

  const handleCategoryChange = (cat: string) => {
    setLightboxIndex(null);
    setSelectedCategory(cat);
  };

  return (
    <section id="portfolio" className="border-t border-[#E4DDD0] bg-[#FAF7F2] py-20 sm:py-28 lg:py-32">
      <div
        ref={ref}
        className={`reveal mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 ${visible ? 'is-visible' : ''}`}
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8D6D3B]">
              Selected Portfolio
            </p>
            <h2 className="mt-3 font-serif text-3xl leading-[1.15] font-medium text-[#1F1F1F] sm:text-4xl lg:text-[2.75rem]">
              Curated interiors across residences, workplaces &amp; retail.
            </h2>
          </div>

          {/* Filter Pills */}
          <div
            role="tablist"
            aria-label="Filter portfolio by space category"
            className="flex flex-wrap gap-2"
          >
            {categories.map((category) => {
              const active = category === selectedCategory;
              return (
                <button
                  key={category}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => handleCategoryChange(category)}
                  className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-all ${
                    active
                      ? 'bg-[#1F1F1F] text-[#FAF7F2]'
                      : 'border border-[#D9D0C1] bg-white text-[#4A4742] hover:border-[#B08D57] hover:text-[#1F1F1F]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading Skeleton or Gallery Grid */}
        {loading && projects.length === 0 ? (
          <div
            className="mt-12 grid gap-7 sm:grid-cols-2 lg:grid-cols-3"
            aria-label="Loading selected portfolio"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-[#E4DDD0] bg-white"
              >
                <div className="aspect-[4/3] animate-pulse bg-[#EAE2D3]" />
                <div className="space-y-3 p-5 sm:p-6">
                  <div className="flex justify-between">
                    <div className="h-3 w-24 animate-pulse rounded bg-[#EAE2D3]" />
                    <div className="h-3 w-14 animate-pulse rounded bg-[#F2ECE1]" />
                  </div>
                  <div className="h-5 w-3/4 animate-pulse rounded bg-[#EAE2D3]" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-[#F2ECE1]" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-dashed border-[#D9D0C1] bg-white/70 px-6 py-12 text-center">
            <h3 className="font-serif text-xl font-medium text-[#1F1F1F]">
              {selectedCategory} projects are not in this portfolio yet.
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#5C5852]">
              Get in touch to discuss a custom interior or 3D visualization project tailored to your space.
            </p>
            <button
              type="button"
              onClick={() => onRequestSimilar(selectedCategory)}
              className="mt-5 cursor-pointer rounded-full bg-[#1F1F1F] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF7F2] transition-colors hover:bg-[#33312E]"
            >
              Discuss a {selectedCategory} Project
            </button>
          </div>
        ) : (
          <div className="mt-12 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProjects.map((project, idx) => (
              <article
                key={project.id}
                className="group overflow-hidden rounded-2xl border border-[#E4DDD0] bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_50px_-26px_rgba(31,31,31,0.24)]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setLightboxIndex(idx);
                    void trackSiteEvent('portfolio_open', project.title);
                  }}
                  className="block w-full cursor-pointer text-left focus-visible:outline-offset-[-4px]"
                  aria-label={`Inspect ${project.title} in ${project.category}`}
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#EAE2D3]">
                    <img
                      src={project.image}
                      alt={project.alt}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1F1F1F]/65 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    <span className="absolute top-3.5 left-3.5 rounded-full bg-[#FAF7F2]/92 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1F1F1F] backdrop-blur-xs">
                      {project.category}
                    </span>
                    <span className="absolute right-3.5 bottom-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#1F1F1F]/85 px-3 py-1.5 text-[11px] font-medium text-[#FAF7F2] opacity-0 backdrop-blur-xs transition-opacity duration-300 group-hover:opacity-100">
                      <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                      Inspect
                    </span>
                  </div>

                  <div className="p-5 sm:p-6">
                    <div className="flex items-center justify-between text-xs text-[#6B665E]">
                      <span>{project.location}</span>
                      <span>{project.area || project.year}</span>
                    </div>
                    <h3 className="mt-2 font-serif text-xl font-medium text-[#1F1F1F] transition-colors group-hover:text-[#8D6D3B]">
                      {project.title}
                    </h3>
                    {project.scope && (
                      <p className="mt-1.5 text-xs font-medium tracking-wide text-[#4A5A46]">
                        {project.scope}
                      </p>
                    )}
                  </div>
                </button>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {activeProject && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-project-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181715]/88 p-4 backdrop-blur-sm sm:p-6"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative grid max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-[#FAF7F2] text-[#1F1F1F] shadow-2xl lg:grid-cols-12 lg:overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close project lightbox"
              className="absolute top-4 right-4 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#1F1F1F]/85 text-[#FAF7F2] transition-colors hover:bg-[#1F1F1F]"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Image Panel */}
            <div className="relative flex flex-col justify-between bg-[#1F1F1F] lg:col-span-7">
              <div className="relative flex-1">
                <img
                  src={activeGalleryImages[activeImageIndex] ?? activeProject.image}
                  alt={activeProject.alt}
                  className="h-full max-h-[55vh] w-full object-cover lg:max-h-[74vh]"
                />

                {filteredProjects.length > 1 && (
                  <div className="absolute inset-x-4 bottom-4 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex(
                          (lightboxIndex - 1 + filteredProjects.length) % filteredProjects.length,
                        )
                      }
                      aria-label="Previous project"
                      className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#FAF7F2]/90 text-[#1F1F1F] shadow-md transition-colors hover:bg-white"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <span className="rounded-full bg-[#1F1F1F]/80 px-3 py-1 text-xs font-medium text-[#FAF7F2]">
                      {lightboxIndex + 1} / {filteredProjects.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex((lightboxIndex + 1) % filteredProjects.length)
                      }
                      aria-label="Next project"
                      className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#FAF7F2]/90 text-[#1F1F1F] shadow-md transition-colors hover:bg-white"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                )}
              </div>

              {activeGalleryImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto border-t border-white/15 bg-[#181715] p-3">
                  {activeGalleryImages.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      aria-label={`View image ${idx + 1} of ${activeProject.title}`}
                      className={`relative h-14 w-20 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 transition-all ${
                        idx === activeImageIndex
                          ? 'border-[#D6B884] opacity-100'
                          : 'border-transparent opacity-60 hover:opacity-90'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Project Details Panel */}
            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8D6D3B]">
                  {activeProject.category}
                  {activeProject.year ? ` · ${activeProject.year}` : ''}
                </p>
                <h3
                  id="lightbox-project-title"
                  className="mt-2 font-serif text-2xl font-medium text-[#1F1F1F] sm:text-3xl"
                >
                  {activeProject.title}
                </h3>
                {(activeProject.location || activeProject.area) && (
                  <p className="mt-1 text-sm text-[#5C5852]">
                    {[activeProject.location, activeProject.area].filter(Boolean).join(' · ')}
                  </p>
                )}

                <p className="mt-5 text-sm leading-relaxed text-[#4A4742]">
                  {activeProject.summary}
                </p>

                {activeProject.scope && (
                  <div className="mt-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6B665E]">
                      Scope
                    </p>
                    <p className="mt-1 text-sm font-medium text-[#1F1F1F]">{activeProject.scope}</p>
                  </div>
                )}

                {activeProject.materials && activeProject.materials.length > 0 && (
                  <div className="mt-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6B665E]">
                      Key Materials
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {activeProject.materials.map((mat) => (
                        <span
                          key={mat}
                          className="rounded-full border border-[#D9D0C1] bg-white px-3 py-1 text-xs font-medium text-[#4A4742]"
                        >
                          {mat}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-8 border-t border-[#E4DDD0] pt-5">
                <button
                  type="button"
                  onClick={() => {
                    const cat = activeProject.category;
                    setLightboxIndex(null);
                    onRequestSimilar(cat);
                  }}
                  className="w-full cursor-pointer rounded-full bg-[#1F1F1F] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF7F2] transition-colors hover:bg-[#33312E]"
                >
                  Request Similar Design
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
