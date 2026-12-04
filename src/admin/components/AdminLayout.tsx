import type { ReactNode } from 'react';
import { ExternalLink, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../../data/siteConfig';
import { useAuth } from '../context/AuthContext';
import { useAdminMeta } from '../hooks/useAdminMeta';

interface AdminLayoutProps {
  title?: string;
  children: ReactNode;
}

export function AdminLayout({ title = 'Studio Admin | Arka 3D Design', children }: AdminLayoutProps) {
  useAdminMeta(title);
  const { user, signOut } = useAuth();

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F1F1F]">
      <header className="sticky top-0 z-30 border-b border-[#E4DDD0] bg-[#FAF7F2]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/favicon.svg"
              alt=""
              aria-hidden="true"
              className="h-9 w-9 shrink-0 rounded-lg"
            />
            <div className="leading-none">
              <span className="block font-serif text-base font-semibold tracking-[0.2em] sm:text-lg">
                {SITE_CONFIG.wordmarkMain}
              </span>
              <span className="mt-1 block text-[10px] font-medium uppercase tracking-[0.28em] text-[#8D6D3B]">
                Studio CMS
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {user?.email && (
              <span className="hidden rounded-full border border-[#E4DDD0] bg-white px-3 py-1.5 text-xs text-[#5C5852] md:inline-block">
                {user.email}
              </span>
            )}

            <Link
              to="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D0C1] bg-white px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#1F1F1F] transition-colors hover:border-[#B08D57]"
            >
              <span>View Site</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            {user && (
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1F1F1F] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF7F2] transition-colors hover:bg-[#33312E]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">{children}</main>
    </div>
  );
}
