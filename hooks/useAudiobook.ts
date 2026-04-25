import { useEffect, useState } from 'react';

import { getAudiobookById } from '../data/mockAudiobooks';
import { apiFetch, getApiBaseUrl } from '../lib/api';
import { normalizeAudiobookRow } from '../lib/normalizeAudiobook';
import { useAppStore } from '../stores/useAppStore';
import type { MockAudiobook } from '../types/models';

export function useAudiobook(id: string | undefined) {
  const token = useAppStore((s) => s.accessToken);
  const [book, setBook] = useState<MockAudiobook | null>(() =>
    id ? getAudiobookById(id) ?? null : null,
  );
  const [loading, setLoading] = useState(() =>
    id ? !getAudiobookById(id) : true,
  );

  useEffect(() => {
    if (!id) {
      setBook(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      const local = getAudiobookById(id);
      if (local) {
        if (!cancelled) {
          setBook(local);
          setLoading(false);
        }
        return;
      }
      const devTestAudiobook = useAppStore.getState().devTestAudiobook;
      if (__DEV__ && devTestAudiobook?.id === id) {
        if (!cancelled) {
          setBook(devTestAudiobook);
          setLoading(false);
        }
        return;
      }
      const base = getApiBaseUrl();
      if (base && token) {
        setLoading(true);
        try {
          const res = await apiFetch(`/audiobooks/${id}`, { token });
          if (res.ok) {
            const row = (await res.json()) as Record<string, unknown>;
            if (!cancelled) setBook(normalizeAudiobookRow(row));
          } else if (!cancelled) setBook(null);
        } finally {
          if (!cancelled) setLoading(false);
        }
        return;
      }
      if (!cancelled) {
        setBook(null);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, token]);

  return { book, loading };
}
