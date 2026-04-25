import Slider from '@react-native-community/slider';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getFilterTagsForAudiobook } from '../../../../data/mockAudiobooks';
import { colors } from '../../../../constants/theme';
import { usePlaybackFilters } from '../../../../hooks/usePlaybackFilters';
import { useAudiobook } from '../../../../hooks/useAudiobook';
import { apiFetch, getApiBaseUrl } from '../../../../lib/api';
import { putPlayback } from '../../../../lib/authApi';
import { normalizeFilterTagRow } from '../../../../lib/normalizeAudiobook';
import { createAudioProviderForBook } from '../../../../services/audioProviders';
import { useAppStore } from '../../../../stores/useAppStore';
import type { MockFilterTag } from '../../../../types/models';

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const s = Math.floor(seconds % 60);
  const m = Math.floor(seconds / 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function PlayerScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const { book, loading } = useAudiobook(id);
  const token = useAppStore((s) => s.accessToken);
  const setPlaybackPositionMs = useAppStore((s) => s.setPlaybackPositionMs);
  const enabledCategories = useAppStore((s) => s.enabledCategories);
  const filterAction = useAppStore((s) => s.filterAction);
  const audioProvider = useMemo(
    () => (book ? createAudioProviderForBook(book) : null),
    [book],
  );

  const [tags, setTags] = useState<MockFilterTag[]>(() =>
    id ? getFilterTagsForAudiobook(id) : [],
  );

  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [debugLines, setDebugLines] = useState<string[]>([]);
  const lastLoggedDurationRef = useRef<number | null>(null);
  const position = positionMs / 1000;
  const duration = durationMs / 1000;

  const logPlayback = useCallback(
    (message: string, details?: Record<string, unknown>) => {
      if (!__DEV__) return;
      const timestamp = new Date().toLocaleTimeString();
      const suffix = details ? ` ${JSON.stringify(details)}` : '';
      const line = `${timestamp} ${message}${suffix}`;
      console.log(`[ezlisten:player] ${message}`, details ?? '');
      setDebugLines((current) => [line, ...current].slice(0, 8));
    },
    [],
  );

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    void (async () => {
      const base = getApiBaseUrl();
      if (!base || !token) {
        setTags(getFilterTagsForAudiobook(id));
        return;
      }
      try {
        const res = await apiFetch(`/audiobooks/${id}/filter-tags`, { token });
        if (!res.ok) throw new Error('tags');
        const rows = (await res.json()) as Record<string, unknown>[];
        if (!cancelled) setTags(rows.map(normalizeFilterTagRow));
      } catch {
        if (!cancelled) setTags(getFilterTagsForAudiobook(id));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, token]);

  usePlaybackFilters(positionMs, {
    enabledCategories,
    tags,
    audioProvider,
    isPlaying,
  });

  useEffect(() => {
    if (!book || !audioProvider) return;
    let cancelled = false;

    void (async () => {
      try {
        setPlaybackError(null);
        logPlayback('load start', {
          id: book.id,
          url: book.audioUrl,
          provider: audioProvider.constructor.name,
        });
        await audioProvider.loadBook(book.id);
        logPlayback('load complete');
        const resume = useAppStore.getState().playbackPositionMs;
        if (resume > 0) {
          logPlayback('resume seek', { resume });
          await audioProvider.seekTo(resume);
        }
        if (audioProvider.supportsDirectPlayback) {
          await audioProvider.play();
          logPlayback('auto play');
          if (!cancelled) setIsPlaying(true);
        }

        const [nextPosition, nextDuration] = await Promise.all([
          audioProvider.getPosition(),
          audioProvider.getDuration(),
        ]);
        logPlayback('initial status', {
          positionMs: nextPosition,
          durationMs: nextDuration,
        });
        if (!cancelled) {
          setPositionMs(nextPosition);
          setDurationMs(nextDuration);
        }
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Unknown playback error';
        console.error('[ezlisten:player] load failed', e);
        logPlayback('load failed', { message });
        if (!cancelled) {
          setPlaybackError(message);
          setIsPlaying(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      setIsPlaying(false);
      void audioProvider.pause();
      void audioProvider.setVolume(1);
    };
  }, [audioProvider, book, logPlayback]);

  useEffect(() => {
    if (!audioProvider) return;
    let cancelled = false;

    const refresh = () => {
      void (async () => {
        try {
          const [nextPosition, nextDuration, nextIsPlaying] = await Promise.all([
            audioProvider.getPosition(),
            audioProvider.getDuration(),
            audioProvider.isPlaying(),
          ]);
          if (!cancelled) {
            setPositionMs(nextPosition);
            setDurationMs(nextDuration);
            setIsPlaying(nextIsPlaying);
            if (lastLoggedDurationRef.current !== nextDuration) {
              lastLoggedDurationRef.current = nextDuration;
              logPlayback('duration update', {
                positionMs: nextPosition,
                durationMs: nextDuration,
                isPlaying: nextIsPlaying,
              });
            }
          }
        } catch (e) {
          if (__DEV__) {
            console.log('[ezlisten:player] refresh skipped', e);
          }
          // The provider may not be loaded yet during the initial render.
        }
      })();
    };

    refresh();
    const interval = setInterval(refresh, 500);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [audioProvider, logPlayback]);

  useEffect(() => {
    setPlaybackPositionMs(positionMs);
  }, [positionMs, setPlaybackPositionMs]);

  useEffect(() => {
    if (!id || !getApiBaseUrl() || !token) return;
    const t = setTimeout(() => {
      void putPlayback(token, id, {
        currentPositionMs: positionMs,
        selectedFilters: { enabledCategories, filterAction },
      });
    }, 1500);
    return () => clearTimeout(t);
  }, [positionMs, id, token, enabledCategories, filterAction]);

  if (loading || !book) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Loading…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{book.title}</Text>
      <Text style={styles.author}>{book.author}</Text>
      <View style={styles.row}>
        <Text style={styles.time}>{formatTime(position)}</Text>
        <Text style={styles.time}>{formatTime(duration)}</Text>
      </View>
      <Slider
        style={styles.slider}
        minimumValue={0}
        maximumValue={duration > 0 ? duration : 1}
        value={Math.min(position, duration > 0 ? duration : 1)}
        minimumTrackTintColor={colors.accent}
        maximumTrackTintColor={colors.border}
        thumbTintColor={colors.text}
        onSlidingComplete={(v) => {
          const nextPosition = Math.round(v * 1000);
          setPositionMs(nextPosition);
          void audioProvider?.seekTo(nextPosition);
        }}
      />
      <View style={styles.controls}>
        <Pressable
          style={styles.controlBtn}
          onPress={async () => {
            if (!audioProvider) return;
            const p = await audioProvider.getPosition();
            logPlayback('skip back', { fromMs: p, toMs: Math.max(0, p - 15_000) });
            await audioProvider.seekTo(Math.max(0, p - 15_000));
          }}
        >
          <Text style={styles.controlLabel}>-15s</Text>
        </Pressable>
        <Pressable
          style={styles.play}
          onPress={() => {
            if (!audioProvider) return;
            if (isPlaying) {
              setIsPlaying(false);
              logPlayback('pause tap');
              void audioProvider.pause();
            } else {
              setIsPlaying(true);
              logPlayback('play tap');
              void audioProvider.play();
            }
          }}
        >
          <Text style={styles.playLabel}>{isPlaying ? 'Pause' : 'Play'}</Text>
        </Pressable>
        <Pressable
          style={styles.controlBtn}
          onPress={async () => {
            if (!audioProvider) return;
            const p = await audioProvider.getPosition();
            const next = Math.min(duration * 1000, p + 30_000);
            logPlayback('skip forward', { fromMs: p, toMs: next });
            await audioProvider.seekTo(next);
          }}
        >
          <Text style={styles.controlLabel}>+30s</Text>
        </Pressable>
      </View>
      <Text style={styles.hint}>
        Filters: {filterAction} · categories respect Filter settings. Demo tags
        target a ~15s sample MP3.
      </Text>
      {__DEV__ ? (
        <View style={styles.debugPanel}>
          <Text style={styles.debugTitle}>Playback logs</Text>
          <Text style={styles.debugLine}>URL: {book.audioUrl}</Text>
          <Text style={styles.debugLine}>
            State: {isPlaying ? 'playing' : 'paused'} · {positionMs}ms /{' '}
            {durationMs}ms
          </Text>
          {playbackError ? (
            <Text style={styles.debugError}>Error: {playbackError}</Text>
          ) : null}
          {debugLines.map((line) => (
            <Text key={line} style={styles.debugLine}>
              {line}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  muted: { color: colors.muted },
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: 20,
    gap: 8,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  author: { color: colors.muted, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  time: { color: colors.muted, fontVariant: ['tabular-nums'] },
  slider: { width: '100%', height: 40 },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 8,
  },
  controlBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
  },
  controlLabel: { color: colors.text },
  play: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  playLabel: { color: colors.text, fontWeight: '700' },
  hint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 16,
  },
  debugPanel: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 4,
  },
  debugTitle: { color: colors.text, fontSize: 13, fontWeight: '700' },
  debugLine: { color: colors.muted, fontSize: 11, lineHeight: 15 },
  debugError: { color: colors.danger, fontSize: 11, lineHeight: 15 },
});
