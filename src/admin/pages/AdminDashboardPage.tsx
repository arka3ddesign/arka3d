import { useState } from 'react';
import { BarChart3, Images, MessageSquareQuote } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { AnalyticsDashboard } from '../components/AnalyticsDashboard';
import { PerspectivesManager } from '../components/PerspectivesManager';
import { PortfolioManager } from '../components/PortfolioManager';

type AdminTab = 'portfolio' | 'perspectives' | 'analytics';

export function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('portfolio');

  return (
    <AdminLayout>
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#E4DDD0] pb-6 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8D6D3B]">
            Content &amp; Insights
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-medium text-[#1F1F1F]">Studio Dashboard</h1>
        </div>

        <div
          role="tablist"
          aria-label="Admin content and analytics sections"
          className="inline-flex w-full flex-wrap rounded-2xl border border-[#D9D0C1] bg-white p-1 sm:w-auto sm:flex-nowrap sm:rounded-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'portfolio'}
            onClick={() => setActiveTab('portfolio')}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors sm:flex-initial ${
              activeTab === 'portfolio'
                ? 'bg-[#1F1F1F] text-[#FAF7F2]'
                : 'text-[#4A4742] hover:text-[#1F1F1F]'
            }`}
          >
            <Images className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Selected Portfolio</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'perspectives'}
            onClick={() => setActiveTab('perspectives')}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors sm:flex-initial ${
              activeTab === 'perspectives'
                ? 'bg-[#1F1F1F] text-[#FAF7F2]'
                : 'text-[#4A4742] hover:text-[#1F1F1F]'
            }`}
          >
            <MessageSquareQuote className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Client Perspectives</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'analytics'}
            onClick={() => setActiveTab('analytics')}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors sm:flex-initial ${
              activeTab === 'analytics'
                ? 'bg-[#1F1F1F] text-[#FAF7F2]'
                : 'text-[#4A4742] hover:text-[#1F1F1F]'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Analytics</span>
          </button>
        </div>
      </div>

      {activeTab === 'portfolio' && <PortfolioManager />}
      {activeTab === 'perspectives' && <PerspectivesManager />}
      {activeTab === 'analytics' && <AnalyticsDashboard />}
    </AdminLayout>
  );
}
