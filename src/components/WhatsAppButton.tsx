import { MessageCircle } from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';
import { trackSiteEvent } from '../lib/analytics';

export function WhatsAppButton() {
  const href = `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
    SITE_CONFIG.whatsappPrefill,
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={() => {
        void trackSiteEvent('whatsapp_click', 'WhatsApp Studio Button');
      }}
      aria-label="Chat with Arka 3D Design on WhatsApp"
      className="fixed right-5 bottom-5 z-30 inline-flex items-center gap-2.5 rounded-full bg-[#1F1F1F] px-4 py-3 text-xs font-semibold tracking-wide text-[#FAF7F2] shadow-[0_14px_34px_-10px_rgba(31,31,31,0.55)] ring-1 ring-[#B08D57]/60 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#2F5D46] hover:ring-white/30 sm:right-7 sm:bottom-7"
    >
      <MessageCircle className="h-4 w-4 text-[#D6B884]" aria-hidden="true" />
      <span className="hidden sm:inline">WhatsApp Studio</span>
    </a>
  );
}
