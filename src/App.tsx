import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Preloader } from './components/Preloader';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { About } from './components/About';
import { Services } from './components/Services';
import { VisualizationShowcase } from './components/VisualizationShowcase';
import { Portfolio } from './components/Portfolio';
import { Process } from './components/Process';
import { WhyChooseUs } from './components/WhyChooseUs';
import { Testimonials } from './components/Testimonials';
import { FAQ } from './components/FAQ';
import { Contact, type PrefillInquiry } from './components/Contact';
import { Footer } from './components/Footer';
import { WhatsAppButton } from './components/WhatsAppButton';
import { ProtectedRoute } from './admin/components/ProtectedRoute';
import { useAuth } from './admin/context/AuthContext';
import { trackPageView } from './lib/analytics';

const AdminLoginPage = lazy(() =>
  import('./admin/pages/AdminLoginPage').then((mod) => ({ default: mod.AdminLoginPage })),
);
const AdminResetPasswordPage = lazy(() =>
  import('./admin/pages/AdminResetPasswordPage').then((mod) => ({
    default: mod.AdminResetPasswordPage,
  })),
);
const AdminDashboardPage = lazy(() =>
  import('./admin/pages/AdminDashboardPage').then((mod) => ({ default: mod.AdminDashboardPage })),
);

const CATEGORY_TO_PROJECT_TYPE: Record<string, string> = {
  'Living Room': 'Residential Interior',
  Bedroom: 'Residential Interior',
  Kitchen: 'Modular Kitchen & Wardrobe',
  Office: 'Commercial / Office',
  Retail: 'Retail Boutique',
  '3D Render': '3D Visualization Only',
  '3D Renders': '3D Visualization Only',
  Exterior: '3D Visualization Only',
  Other: 'Residential Interior',
};

function PublicHomePage() {
  const [prefill, setPrefill] = useState<PrefillInquiry | null>(null);

  const scrollToSection = (selector: string) => {
    document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleBookConsultation = () => {
    setPrefill({ projectType: '', budgetRange: '', timestamp: Date.now() });
    scrollToSection('#contact');
  };

  const handleRequestSimilar = (category: string) => {
    const mappedType = CATEGORY_TO_PROJECT_TYPE[category] ?? 'Residential Interior';
    setPrefill({ projectType: mappedType, budgetRange: '', timestamp: Date.now() });
    scrollToSection('#contact');
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F1F1F]">
      <Preloader />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-[#1F1F1F] focus:px-5 focus:py-2.5 focus:text-xs focus:font-semibold focus:text-[#FAF7F2]"
      >
        Skip to main content
      </a>

      <Navbar onBookClick={handleBookConsultation} />

      <main id="main-content" className="overflow-x-clip">
        <Hero
          onBookClick={handleBookConsultation}
          onWorkClick={() => scrollToSection('#portfolio')}
        />
        <About />
        <Services />
        <VisualizationShowcase />
        <Portfolio onRequestSimilar={handleRequestSimilar} />
        <Process />
        <WhyChooseUs />
        <Testimonials />
        <FAQ />
        <Contact prefill={prefill} />
      </main>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}

function AdminRouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4 text-[#1F1F1F]">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#D9D0C1] border-t-[#B08D57]" />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#5C5852]">
          Loading Studio Admin
        </p>
      </div>
    </div>
  );
}

function RecoveryWatcher() {
  const { passwordRecovery } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (passwordRecovery && location.pathname !== '/admin/reset-password') {
      navigate('/admin/reset-password', { replace: true });
    }
  }, [passwordRecovery, location.pathname, navigate]);

  return null;
}

function PageViewTracker() {
  const location = useLocation();

  useEffect(() => {
    if (location.pathname.startsWith('/admin')) return;
    void trackPageView(location.pathname || '/');
  }, [location.pathname]);

  return null;
}

export function App() {
  return (
    <>
      <RecoveryWatcher />
      <PageViewTracker />
      <Routes>
        <Route path="/" element={<PublicHomePage />} />
        <Route
          path="/admin/login"
          element={
            <Suspense fallback={<AdminRouteFallback />}>
              <AdminLoginPage />
            </Suspense>
          }
        />
        <Route
          path="/admin/reset-password"
          element={
            <Suspense fallback={<AdminRouteFallback />}>
              <AdminResetPasswordPage />
            </Suspense>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <Suspense fallback={<AdminRouteFallback />}>
                <AdminDashboardPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route path="/admin/*" element={<Navigate to="/admin" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
