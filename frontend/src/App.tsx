import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { MuseumDemoApp } from './demo/MuseumDemoApp';

const AdminPortal = lazy(() =>
  import('./demo/admin/AdminPortal').then((m) => ({ default: m.AdminPortal }))
);

function RouteLoadingFallback() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center px-4">
      <div className="text-center space-y-2">
        <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#E4E4E7] border-t-[#78350F]" />
        <p className="text-xs text-[#64748B]">Đang tải dữ liệu bảo tàng...</p>
      </div>
    </div>
  );
}

function isAdminLocation(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname.startsWith('/admin') ||
    window.location.hash.startsWith('#/admin')
  );
}

export function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(isAdminLocation);

  useEffect(() => {
    const syncRoute = () => setIsAdminRoute(isAdminLocation());
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  useEffect(() => {
    // The visitor portal sets its own title, in the visitor's language.
    if (isAdminRoute) document.title = 'VME Operations — Cổng Quản trị Bảo tàng';
  }, [isAdminRoute]);

  const navigateToAdmin = useCallback(() => {
    window.location.hash = '#/admin';
    setIsAdminRoute(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigateToVisitor = useCallback(() => {
    if (window.location.pathname.startsWith('/admin')) {
      window.history.pushState(null, '', '/');
    } else if (window.location.hash) {
      window.history.pushState(null, '', window.location.pathname || '/');
    }
    setIsAdminRoute(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (isAdminRoute) {
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <AdminPortal onBackToVisitor={navigateToVisitor} />
      </Suspense>
    );
  }

  return <MuseumDemoApp onOpenAdmin={navigateToAdmin} />;
}

export default App;
