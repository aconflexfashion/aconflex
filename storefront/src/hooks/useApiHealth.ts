import { useEffect, useState } from 'react';
import type { HealthStatus } from '@fashion-store/shared';
import { fetchHealth } from '../services/api';

export function useApiHealth() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchHealth(controller.signal)
      .then((data) => {
        setHealth(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if ((err as Error).name !== 'AbortError') {
          setError(err instanceof Error ? err.message : 'Service unavailable');
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  return { health, loading, error };
}
