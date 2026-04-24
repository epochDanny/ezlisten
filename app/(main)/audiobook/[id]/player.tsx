import Slider from '@react-native-community/slider';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import TrackPlayer, { State, usePlaybackState, useProgress } from 'react-native-track-player';

import { getFilterTagsForAudiobook } from '../../../../data/mockAudiobooks';
import { colors } from '../../../../constants/theme';
import { usePlaybackFilters } from '../../../../hooks/usePlaybackFilters';
import { useAudiobook } from '../../../../hooks/useAudiobook';
import { apiFetch, getApiBaseUrl } from '../../../../lib/api';
import { putPlayback } from '../../../../lib/authApi';
import { normalizeFilterTagRow } from '../../../../lib/normalizeAudiobook';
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

  const [tags, setTags] = useState<MockFilterTag[]>(() =>
    id ? getFilterTagsForAudiobook(id) : [],
  );

  const { position, duration } = useProgress(500);
  const playback = usePlaybackState();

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

  usePlaybackFilters(position * 1000, {
    enabledCategories,
    filterAction,
    tags,
  });

  useEffect(() => {
    if (!book) return;
    void (async () => {
      await TrackPlayer.reset();
      await TrackPlayer.add({
        id: book.id,
        url: book.audioUrl,
        title: book.title,
        artist: book.author,
        artwork: book.coverImageUrl,
      });
      const resume = useAppStore.getState().playbackPositionMs;
      if (resume > 0) {
        await TrackPlayer.seekTo(resume / 1000);
      }
      await TrackPlayer.play();
    })();
    return () => {
      void TrackPlayer.reset();
      void TrackPlayer.setVolume(1);
    };
  }, [book?.id, book?.audioUrl]);

  useEffect(() => {
    setPlaybackPositionMs(Math.round(position * 1000));
  }, [position, setPlaybackPositionMs]);

  useEffect(() => {
    if (!id || !getApiBaseUrl() || !token) return;
    const t = setTimeout(() => {
      void putPlayback(token, id, {
        currentPositionMs: Math.round(position * 1000),
        selectedFilters: { enabledCategories, filterAction },
      });
    }, 1500);
    return () => clearTimeout(t);
  }, [position, id, token, enabledCategories, filterAction]);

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
        onSlidingComplete={(v) => void TrackPlayer.seekTo(v)}
      />
      <View style={styles.controls}>
        <Pressable
          style={styles.controlBtn}
          onPress={async () => {
            const p = await TrackPlayer.getPosition();
            await TrackPlayer.seekTo(Math.max(0, p - 15));
          }}
        >
          <Text style={styles.controlLabel}>-15s</Text>
        </Pressable>
        <Pressable
          style={styles.play}
          onPress={() => {
            if (playback.state === State.Playing) void TrackPlayer.pause();
            else void TrackPlayer.play();
          }}
        >
          <Text style={styles.playLabel}>
            {playback.state === State.Playing ? 'Pause' : 'Play'}
          </Text>
        </Pressable>
        <Pressable
          style={styles.controlBtn}
          onPress={async () => {
            const p = await TrackPlayer.getPosition();
            const d = await TrackPlayer.getDuration();
            await TrackPlayer.seekTo(Math.min(d, p + 30));
          }}
        >
          <Text style={styles.controlLabel}>+30s</Text>
        </Pressable>
      </View>
      <Text style={styles.hint}>
        Filters: {filterAction} · categories respect Filter settings. Demo tags
        target a ~15s sample MP3.
      </Text>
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
});
