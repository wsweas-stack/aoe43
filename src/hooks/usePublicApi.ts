import { useEffect, useRef, useState } from 'react';
import { publicApiGet, type ApiEnvelope } from '../lib/publicApi';

type State<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
};

export function usePublicApi<T>(path: string | null, cache = true): State<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(Boolean(path));
  const [error, setError] = useState<string | null>(null);
  const requestNumber = useRef(0);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!path) {
      setLoading(false);
      return;
    }

    const number = ++requestNumber.current;
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    publicApiGet<T>(path, cache)
      .then((response: ApiEnvelope<T>) => {
        if (requestNumber.current !== number) return;
        setData(response.data);
      })
      .catch((caught: unknown) => {
        if (requestNumber.current !== number) return;
        setError(caught instanceof Error ? caught.message : 'تعذر تحميل البيانات.');
      })
      .finally(() => {
        if (requestNumber.current === number) setLoading(false);
      });

    return () => controller.abort();
  }, [path, cache, attempt]);

  return {
    data,
    loading,
    error,
    retry: () => setAttempt((value) => value + 1),
  };
}
