import { useCallback, useEffect, useState } from 'react';
import { MuseumDemoApp } from './demo/MuseumDemoApp';
import { AdminPortal } from './demo/admin/AdminPortal';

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
    document.title = isAdminRoute
      ? 'VME Operations — Cổng Quản trị Bảo tàng'
      : 'Bảo tàng Dân tộc học Việt Nam — Cổng Du khách';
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
    return <AdminPortal onBackToVisitor={navigateToVisitor} />;
  }

  return <MuseumDemoApp onOpenAdmin={navigateToAdmin} />;
}

export default App;
