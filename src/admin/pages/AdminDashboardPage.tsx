import { useEffect, useState } from 'react';
import { BarChart3, Images, Inbox, MessageSquareQuote } from 'lucide-react';
import { fetchNewInquiriesCount } from '../../services/inquiriesApi';
import { AdminLayout } from '../components/AdminLayout';
import { AnalyticsDashboard } from '../components/AnalyticsDashboard';
import { InquiriesManager } from '../components/InquiriesManager';
import { PerspectivesManager } from '../components/PerspectivesManager';
import { PortfolioManager } from '../components/PortfolioManager';

type AdminTab = 'portfolio' | 'perspectives' | 'inquiries' | 'analytics';

export function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('portfolio');
  const [newInquiriesCount, setNewInquiriesCount] = useState(0);

  useEffect(() => {
    let active = true;
    fetchNewInquiriesCount()
      .then((count) => {
        if (active) setNewInquiriesCount(count);
      })
      .catch(() => {
        // Non-blocking badge count fetch
      });
    return () => {
      active = false;
    };
  }, []);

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
          className="inline-flex w-full flex-wrap rounded-2xl border border-[#D9D0C1] bg-white p-1 md:w-auto md:flex-nowrap md:rounded-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'portfolio'}
            onClick={() => setActiveTab('portfolio')}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors md:flex-initial ${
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
            className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors md:flex-initial ${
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
            aria-selected={activeTab === 'inquiries'}
            onClick={() => setActiveTab('inquiries')}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors md:flex-initial ${
              activeTab === 'inquiries'
                ? 'bg-[#1F1F1F] text-[#FAF7F2]'
                : 'text-[#4A4742] hover:text-[#1F1F1F]'
            }`}
          >
            <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Inquiries</span>
            {newInquiriesCount > 0 && (
              <span
                data-testid="new-inquiries-badge"
                aria-label={`${newInquiriesCount} new ${newInquiriesCount === 1 ? 'inquiry' : 'inquiries'}`}
                className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                  activeTab === 'inquiries'
                    ? 'bg-[#B08D57] text-[#1F1F1F]'
                    : 'bg-[#1F1F1F] text-[#FAF7F2]'
                }`}
              >
                {newInquiriesCount}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'analytics'}
            onClick={() => setActiveTab('analytics')}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors md:flex-initial ${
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
      {activeTab === 'inquiries' && <InquiriesManager onNewCountChange={setNewInquiriesCount} />}
      {activeTab === 'analytics' && <AnalyticsDashboard />}
    </AdminLayout>
  );
}
