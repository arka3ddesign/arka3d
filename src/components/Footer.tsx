import { useState } from 'react';
import { ArrowRight, Check, Instagram, Youtube } from 'lucide-react';
import { NAV_LINKS, SITE_CONFIG } from '../data/siteConfig';
import { SERVICES } from '../data/services';

export function Footer() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'subscribed'>('idle');

  const handleSubscribe = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      setStatus('error');
      return;
    }
    setStatus('subscribed');
    setEmail('');
  };

  return (
    <footer className="bg-[#1F1F1F] pt-16 pb-20 text-[#FAF7F2] sm:pb-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="grid gap-12 border-b border-white/12 pb-14 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <a href="#home" className="inline-flex items-center gap-3 leading-none">
            <img src="/favicon.svg" alt="" aria-hidden="true" className="h-10 w-10 shrink-0 rounded-lg" />
            <span className="flex flex-col">
              <span className="font-serif text-xl font-semibold tracking-[0.22em]">
                {SITE_CONFIG.wordmarkMain}
              </span>
              <span className="mt-1 text-[10px] font-medium tracking-[0.34em] text-[#D6B884]">
                {SITE_CONFIG.wordmarkSub}
              </span>
              </span>
            </a>
            <p className="mt-4 max-w-xs font-serif text-lg italic text-[#E3C998]">
              “{SITE_CONFIG.tagline}”
            </p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#B9B2A6]">
              Interior design consulting, photorealistic 3D visualization, modular kitchens, and
              turnkey execution across Kerala, India.
            </p>

            {/* Social Icons */}
            <div className="mt-6 flex items-center gap-3">
              <a
                href={SITE_CONFIG.socials.instagram}
                target="_blank"
                rel="noreferrer"
                aria-label="Arka 3D Design on Instagram"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-[#E5DEC9] transition-colors hover:border-[#B08D57] hover:text-[#E3C998]"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href={SITE_CONFIG.socials.youtube}
                target="_blank"
                rel="noreferrer"
                aria-label="Arka 3D Design on YouTube"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-[#E5DEC9] transition-colors hover:border-[#B08D57] hover:text-[#E3C998]"
              >
                <Youtube className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6B884]">
              Quick Links
            </h3>
            <ul className="mt-5 space-y-2.5 text-sm text-[#CFC8BC]">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="transition-colors hover:text-white"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6B884]">
              Services
            </h3>
            <ul className="mt-5 space-y-2.5 text-sm text-[#CFC8BC]">
              {SERVICES.map((service) => (
                <li key={service.id}>
                  <a href="#services" className="transition-colors hover:text-white">
                    {service.title}
                  </a>
                </li>
              ))}
              <li>
                <a href="#services" className="transition-colors hover:text-white">
                  Modular Kitchen &amp; Wardrobes
                </a>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6B884]">
              Design Journal
            </h3>
            <p className="mt-5 text-sm leading-relaxed text-[#CFC8BC]">
              Receive monthly Kerala residential case studies, 3D before/after breakdowns, and
              material guides.
            </p>

            <form onSubmit={handleSubscribe} noValidate className="mt-4">
              <label htmlFor="footer-newsletter-email" className="sr-only">
                Email address for design journal
              </label>
              <div className="flex items-center rounded-full border border-white/25 bg-[#292724] p-1 focus-within:border-[#B08D57]">
                <input
                  id="footer-newsletter-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status !== 'idle') setStatus('idle');
                  }}
                  placeholder="Enter your email"
                  aria-invalid={status === 'error'}
                  className="min-w-0 flex-1 bg-transparent px-4 py-2 text-sm text-white placeholder:text-[#9E978B] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Subscribe to newsletter"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#B08D57] text-[#1F1F1F] transition-colors hover:bg-[#D6B884]"
                >
                  {status === 'subscribed' ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {status === 'error' && (
                <p className="mt-2 text-xs text-[#F2A6A2]">
                  Please enter a valid email address.
                </p>
              )}
              {status === 'subscribed' && (
                <p role="status" className="mt-2 text-xs text-[#B6C5B2]">
                  Subscribed to the studio journal (demo preview).
                </p>
              )}
            </form>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 text-xs text-[#9E978B] sm:flex-row sm:pr-44">
          <p>© {SITE_CONFIG.copyrightYear} {SITE_CONFIG.brandName}. All rights reserved.</p>
          <p>Kochi · Thiruvananthapuram · Thrissur · Kozhikode</p>
        </div>
        <p className="mt-3 text-center text-[11px] text-[#7D766B] sm:pr-44 sm:text-left">
          Privacy: This website uses anonymous, cookieless analytics without storing personal data.
        </p>
      </div>
    </footer>
  );
}
