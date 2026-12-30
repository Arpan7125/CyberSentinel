import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import PublicNavbar from '../components/navigation/PublicNavbar';
import Footer from '../components/navigation/Footer';
import ScrollToTop from '../components/ui/ScrollToTop';
import CookieConsent from '../components/ui/CookieConsent';
import Breadcrumbs from '../components/navigation/Breadcrumbs';

function PageLoading() {
  return (
    <div className="flex h-screen items-center justify-center gap-3">
      <div className="spinner size-5" />
      <span className="text-[0.8125rem] text-text-secondary">Loading…</span>
    </div>
  );
}

export default function PublicLayout() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  // Public pages have their own palette (see index.css). The marker goes on
  // <body> so the chatbot, which mounts outside this layout, picks it up too.
  React.useLayoutEffect(() => {
    document.body.dataset.surface = 'public';
    return () => { delete document.body.dataset.surface; };
  }, []);

  // Scroll to top on route change
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="pub-layout">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <PublicNavbar />
      {!isHome && (
        <div className="pub-breadcrumb-bar">
          <div className="pub-container">
            <Breadcrumbs />
          </div>
        </div>
      )}
      <main id="main-content" className="pub-main">
        {/* Without a boundary here the first load suspends the whole layout, so
            the marker is not set and the spinner shows in the dashboard colours. */}
        <React.Suspense fallback={<PageLoading />}>
          <Outlet />
        </React.Suspense>
      </main>
      <Footer />
      <ScrollToTop />
      <CookieConsent />
    </div>
  );
}
