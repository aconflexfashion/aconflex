import { useCallback, useEffect, useState } from 'react';
import type { AdminProfile } from '@fashion-store/shared';
import { adminApi } from '../services/api';

const DEV_PREVIEW_KEY = 'mv_admin_dev_preview';

export function useAdminAuth() {
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDevPreview, setIsDevPreview] = useState(false);

  const checkSession = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.getMe();
      setAdmin(data.admin);
      setIsDevPreview(false);
    } catch {
      if (import.meta.env.DEV && sessionStorage.getItem(DEV_PREVIEW_KEY) === '1') {
        setAdmin({
          id: 'dev-preview',
          email: 'owner@aconflex.com',
          fullName: 'Owner (Local UI Preview)',
          lastLoginAt: null,
        });
        setIsDevPreview(true);
      } else {
        setAdmin(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  const login = async (email: string, password: string) => {
    const data = await adminApi.login(email, password);
    sessionStorage.removeItem(DEV_PREVIEW_KEY);
    setIsDevPreview(false);
    setAdmin(data.admin);
  };

  const enterDevPreview = () => {
    if (!import.meta.env.DEV) return;
    sessionStorage.setItem(DEV_PREVIEW_KEY, '1');
    setAdmin({
      id: 'dev-preview',
      email: 'owner@aconflex.com',
      fullName: 'Owner (Local UI Preview)',
      lastLoginAt: null,
    });
    setIsDevPreview(true);
  };

  const logout = async () => {
    sessionStorage.removeItem(DEV_PREVIEW_KEY);
    if (!isDevPreview) {
      try {
        await adminApi.logout();
      } catch {
        // Ignore network errors on logout
      }
    }
    setIsDevPreview(false);
    setAdmin(null);
  };

  return { admin, loading, isDevPreview, login, logout, enterDevPreview };
}
