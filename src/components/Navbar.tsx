import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NAV_LINKS, SITE_CONFIG } from '../data/siteConfig';

interface NavbarProps {
  onBookClick: () => void;
}

export function Navbar({ onBookClick }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        return;
      }

      if (e.key !== 'Tab') return;
      const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus({ preventScroll: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      menuButtonRef.current?.focus({ preventScroll: true });
    };
  }, [mobileOpen]);

  const handleNavClick = (href: string) => {
    setMobileOpen(false);
    const target = document.querySelector(href);
    target?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'border-b border-[#E4DDD0] bg-[#FAF7F2]/95 text-[#1F1F1F] shadow-[0_6px_30px_-16px_rgba(31,31,31,0.12)] backdrop-blur-md'
          : 'bg-gradient-to-b from-[#1F1F1F]/70 via-[#1F1F1F]/35 to-transparent text-[#FAF7F2]'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-10">
        {/* Brand Wordmark */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('#home');
          }}
          className="group flex items-center gap-2.5 leading-none focus-visible:rounded-sm"
          aria-label="Arka 3D Design — Home"
        >
          <img src="/favicon.svg" alt="" aria-hidden="true" className="h-9 w-9 shrink-0 rounded-lg" />
          <span className="flex flex-col">
            <span className="font-serif text-lg font-semibold tracking-[0.22em] sm:text-xl">
              {SITE_CONFIG.wordmarkMain}
            </span>
            <span
              className={`mt-1 text-[10px] font-medium tracking-[0.34em] transition-colors ${
                scrolled ? 'text-[#8D6D3B]' : 'text-[#D6B884]'
              }`}
            >
              {SITE_CONFIG.wordmarkSub}
            </span>
          </span>
        </a>

        {/* Desktop Nav */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-6 xl:gap-8 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                handleNavClick(link.href);
              }}
              className={`relative text-sm font-medium tracking-wide transition-colors after:absolute after:-bottom-1 after:left-0 after:h-px after:w-0 after:bg-[#B08D57] after:transition-all after:duration-300 hover:after:w-full ${
                scrolled
                  ? 'text-[#1F1F1F]/85 hover:text-[#1F1F1F]'
                  : 'text-[#FAF7F2]/90 hover:text-white'
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Desktop CTA + Mobile Toggle */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBookClick}
            className={`hidden cursor-pointer rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-all duration-300 sm:inline-flex ${
              scrolled
                ? 'bg-[#1F1F1F] text-[#FAF7F2] hover:bg-[#33312E]'
                : 'border border-[#FAF7F2]/60 bg-[#FAF7F2] text-[#1F1F1F] hover:bg-[#EDE6D9]'
            }`}
          >
            Book a Consultation
          </button>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            tabIndex={mobileOpen ? -1 : 0}
            aria-hidden={mobileOpen}
            className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition-colors lg:hidden ${
              scrolled
                ? 'border-[#D9D0C1] text-[#1F1F1F] hover:bg-[#EFE9DE]'
                : 'border-white/35 text-white hover:bg-white/10'
            }`}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <div
        ref={drawerRef}
        id="mobile-nav-drawer"
        role={mobileOpen ? 'dialog' : undefined}
        aria-modal={mobileOpen ? true : undefined}
        aria-label={mobileOpen ? 'Mobile navigation' : undefined}
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
        className={`fixed inset-0 z-50 lg:hidden ${
          mobileOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <div
          onClick={() => setMobileOpen(false)}
          className={`absolute inset-0 bg-[#1F1F1F]/55 backdrop-blur-xs transition-opacity duration-300 ${
            mobileOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div
          className={`absolute top-0 right-0 flex h-full w-full max-w-xs flex-col justify-between bg-[#FAF7F2] p-6 text-[#1F1F1F] shadow-2xl transition-transform duration-300 ${
            mobileOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div>
            <div className="flex items-center justify-between border-b border-[#E4DDD0] pb-4">
              <div className="flex items-center gap-2.5">
                <img src="/favicon.svg" alt="" aria-hidden="true" className="h-9 w-9 shrink-0 rounded-lg" />
                <span className="flex flex-col leading-none">
                  <span className="font-serif text-lg font-semibold tracking-[0.22em]">
                    {SITE_CONFIG.wordmarkMain}
                  </span>
                  <span className="mt-1 text-[10px] font-medium tracking-[0.34em] text-[#8D6D3B]">
                    {SITE_CONFIG.wordmarkSub}
                  </span>
                </span>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D9D0C1] text-[#1F1F1F] hover:bg-[#EFE9DE]"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav aria-label="Mobile Navigation" className="mt-8 flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(link.href);
                  }}
                  className="rounded-lg px-3 py-3 font-serif text-xl text-[#1F1F1F] transition-colors hover:bg-[#F2ECE1]"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="border-t border-[#E4DDD0] pt-5">
            <p className="mb-3 text-xs tracking-wide text-[#5C5852]">
              {SITE_CONFIG.locationShort} · {SITE_CONFIG.tagline}
            </p>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onBookClick();
              }}
              className="w-full cursor-pointer rounded-full bg-[#1F1F1F] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF7F2] transition-colors hover:bg-[#33312E]"
            >
              Book a Consultation
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
