import { useState } from 'react';
import { signOutAdmin } from '../ticketApi';
import { AdminDashboard } from './AdminDashboard';
import { AdminLogin } from './AdminLogin';

const AUTH_STORAGE_KEY = 'vme_admin_demo_auth';

interface AdminPortalProps {
  onBackToVisitor: () => void;
}

export function AdminPortal({ onBackToVisitor }: AdminPortalProps) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(AUTH_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const handleLoginSuccess = () => {
    try {
      window.sessionStorage.setItem(AUTH_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors in restricted contexts
    }
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    signOutAdmin();
    try {
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted contexts
    }
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return <AdminLogin onLoginSuccess={handleLoginSuccess} onBackToVisitor={onBackToVisitor} />;
  }

  return <AdminDashboard onLogout={handleLogout} onBackToVisitor={onBackToVisitor} />;
}
