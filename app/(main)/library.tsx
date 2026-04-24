import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { MOCK_AUDIOBOOKS } from '../../data/mockAudiobooks';
import { colors } from '../../constants/theme';
import { apiFetch, getApiBaseUrl } from '../../lib/api';
import { normalizeAudiobookRow } from '../../lib/normalizeAudiobook';
import { useAppStore } from '../../stores/useAppStore';
import type { MockAudiobook } from '../../types/models';

export default function LibraryScreen() {
  const router = useRouter();
  const logout = useAppStore((s) => s.logout);
  const token = useAppStore((s) => s.accessToken);
  const setSelected = useAppStore((s) => s.setSelectedAudiobookId);
  const [books, setBooks] = useState<MockAudiobook[]>(MOCK_AUDIOBOOKS);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const base = getApiBaseUrl();
    if (!base || !token) {
      setBooks(MOCK_AUDIOBOOKS);
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/audiobooks', { token });
      if (!res.ok) throw new Error(await res.text());
      const data = (await res.json()) as Record<string, unknown>[];
      setBooks(data.map(normalizeAudiobookRow));
    } catch {
      setBooks(MOCK_AUDIOBOOKS);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <View style={styles.screen}>
      <View style={styles.toolbar}>
        <Text style={styles.hint}>
          DRM-free or licensed titles only. No Audible DRM imports.
        </Text>
        <Pressable
          onPress={() => {
            logout();
            router.replace('/login');
          }}
          style={styles.outlineBtn}
        >
          <Text style={styles.outlineLabel}>Log out</Text>
        </Pressable>
      </View>
      {loading ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
      ) : (
        <FlatList
          data={books}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.empty}>No audiobooks yet. Use the demo title.</Text>
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() => {
                setSelected(item.id);
                router.push(`/audiobook/${item.id}`);
              }}
            >
              {item.coverImageUrl ? (
                <Image
                  source={{ uri: item.coverImageUrl }}
                  style={styles.cover}
                />
              ) : (
                <View style={[styles.cover, styles.coverPlaceholder]} />
              )}
              <View style={styles.meta}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.author}>{item.author}</Text>
                <Text style={styles.status}>Status: {item.status}</Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  toolbar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    gap: 8,
  },
  hint: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  outlineBtn: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  outlineLabel: { color: colors.text, fontSize: 14 },
  list: { padding: 16, gap: 12, paddingBottom: 32 },
  card: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cover: { width: 64, height: 64, borderRadius: 8 },
  coverPlaceholder: { backgroundColor: colors.border },
  meta: { flex: 1, justifyContent: 'center' },
  title: { color: colors.text, fontSize: 16, fontWeight: '600' },
  author: { color: colors.muted, marginTop: 4 },
  status: { color: colors.muted, marginTop: 6, fontSize: 12 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 32 },
});
