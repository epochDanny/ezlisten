import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { DevApiSettings } from '../../components/DevApiSettings';
import { MOCK_AUDIOBOOKS } from '../../data/mockAudiobooks';
import { colors } from '../../constants/theme';
import { apiFetch, getApiBaseUrl } from '../../lib/api';
import { uploadAudiobook } from '../../lib/authApi';
import { normalizeAudiobookRow } from '../../lib/normalizeAudiobook';
import { useAppStore } from '../../stores/useAppStore';
import type { MockAudiobook } from '../../types/models';

export default function LibraryScreen() {
  const router = useRouter();
  const logout = useAppStore((s) => s.logout);
  const token = useAppStore((s) => s.accessToken);
  const devTestAudiobook = useAppStore((s) => s.devTestAudiobook);
  const setSelected = useAppStore((s) => s.setSelectedAudiobookId);
  const setDevTestAudiobook = useAppStore((s) => s.setDevTestAudiobook);
  const [books, setBooks] = useState<MockAudiobook[]>(MOCK_AUDIOBOOKS);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const apiBaseUrl = getApiBaseUrl();

  const load = useCallback(async () => {
    const localBooks = getLocalLibraryBooks(devTestAudiobook);
    const base = getApiBaseUrl();
    if (!base || !token) {
      setBooks(localBooks);
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/audiobooks', { token });
      if (!res.ok) throw new Error(await res.text());
      const data = (await res.json()) as Record<string, unknown>[];
      setBooks([...data.map(normalizeAudiobookRow), ...localBooks]);
    } catch {
      setBooks(localBooks);
    } finally {
      setLoading(false);
    }
  }, [devTestAudiobook, token]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const openBook = useCallback(
    (bookId: string) => {
      setSelected(bookId);
      router.push(`/audiobook/${bookId}`);
    },
    [router, setSelected],
  );

  const openDemoBook = useCallback(() => {
    const demo = MOCK_AUDIOBOOKS[0];
    if (!demo) return;
    openBook(demo.id);
  }, [openBook]);

  const pickAndUploadAudio = useCallback(async () => {
    if (!token) {
      Alert.alert(
        'Sign in required',
        'Log in with the backend before uploading audio from your phone.',
      );
      return;
    }

    const result = await DocumentPicker.getDocumentAsync({
      type: ['audio/*'],
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;

    const asset = result.assets[0];
    if (!asset) return;

    try {
      setUploading(true);
      const row = await uploadAudiobook(token, {
        uri: asset.uri,
        name: asset.name ?? 'audio.mp3',
        mimeType: asset.mimeType,
      });
      const uploaded = normalizeAudiobookRow(row);
      setBooks((current) => [
        uploaded,
        ...current.filter((book) => book.id !== uploaded.id),
      ]);
      Alert.alert('Upload complete', `${uploaded.title} is ready to test.`);
      void load();
    } catch (e) {
      Alert.alert(
        'Upload failed',
        e instanceof Error ? e.message : 'Unknown error',
      );
    } finally {
      setUploading(false);
    }
  }, [load, token]);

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
          ListHeaderComponent={
            __DEV__ ? (
              <TestingPanel
                apiBaseUrl={apiBaseUrl}
                devTestAudiobook={devTestAudiobook}
                hasToken={Boolean(token)}
                onOpenDemo={openDemoBook}
                onPickUpload={pickAndUploadAudio}
                onReload={() => void load()}
                onSaveTestAudio={setDevTestAudiobook}
                uploading={uploading}
              />
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.empty}>
                No audiobooks yet. Use the testing panel to open the demo title.
              </Text>
              <Pressable style={styles.primaryBtn} onPress={openDemoBook}>
                <Text style={styles.primaryLabel}>Open demo title</Text>
              </Pressable>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() => openBook(item.id)}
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

function TestingPanel(props: {
  apiBaseUrl: string | null;
  devTestAudiobook: MockAudiobook | null;
  hasToken: boolean;
  onOpenDemo: () => void;
  onPickUpload: () => void;
  onReload: () => void;
  onSaveTestAudio: (book: MockAudiobook | null) => void;
  uploading: boolean;
}) {
  const [testUrl, setTestUrl] = useState(props.devTestAudiobook?.audioUrl ?? '');
  const [testTitle, setTestTitle] = useState(
    props.devTestAudiobook?.title ?? 'Custom test audio',
  );

  const saveTestAudio = () => {
    const audioUrl = testUrl.trim();
    if (!audioUrl) return;
    props.onSaveTestAudio({
      id: 'dev-test-audio',
      title: testTitle.trim() || 'Custom test audio',
      author: 'Testing',
      audioUrl,
      durationMs: 0,
      coverImageUrl: '',
      status: 'ready',
    });
  };

  return (
    <View style={styles.testingPanel}>
      <Text style={styles.testingTitle}>Testing on this device</Text>
      <Text style={styles.testingText}>
        Use the local demo title to test playback, filters, skip, mute, and
        bleep without needing backend audiobook data.
      </Text>
      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>API</Text>
        <Text style={styles.infoValue} numberOfLines={1}>
          {props.apiBaseUrl ?? 'not configured'}
        </Text>
      </View>
      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>Login</Text>
        <Text style={styles.infoValue}>
          {props.hasToken ? 'token present' : 'local/demo only'}
        </Text>
      </View>
      <View style={styles.testingActions}>
        <Pressable style={styles.primaryBtn} onPress={props.onOpenDemo}>
          <Text style={styles.primaryLabel}>Open demo title</Text>
        </Pressable>
        <Pressable
          style={[styles.primaryBtn, props.uploading && styles.buttonDisabled]}
          onPress={props.onPickUpload}
          disabled={props.uploading}
        >
          <Text style={styles.primaryLabel}>
            {props.uploading ? 'Uploading…' : 'Pick audio file'}
          </Text>
        </Pressable>
        <Pressable style={styles.outlineBtn} onPress={props.onReload}>
          <Text style={styles.outlineLabel}>Reload backend</Text>
        </Pressable>
      </View>
      <View style={styles.divider} />
      <Text style={styles.testingTitle}>Test different audio</Text>
      <Text style={styles.testingText}>
        Paste a direct HTTPS MP3/M4A URL for DRM-free spoken-word audio. It will
        be saved on this device and shown in the Library.
      </Text>
      <TextInput
        style={styles.input}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        placeholder="https://example.com/chapter.mp3"
        placeholderTextColor={colors.muted}
        value={testUrl}
        onChangeText={setTestUrl}
      />
      <TextInput
        style={styles.input}
        placeholder="Title"
        placeholderTextColor={colors.muted}
        value={testTitle}
        onChangeText={setTestTitle}
      />
      <View style={styles.testingActions}>
        <Pressable style={styles.primaryBtn} onPress={saveTestAudio}>
          <Text style={styles.primaryLabel}>Save test audio</Text>
        </Pressable>
        <Pressable
          style={styles.outlineBtn}
          onPress={() => {
            props.onSaveTestAudio(null);
            setTestUrl('');
            setTestTitle('Custom test audio');
          }}
        >
          <Text style={styles.outlineLabel}>Clear test audio</Text>
        </Pressable>
      </View>
      <DevApiSettings />
    </View>
  );
}

function getLocalLibraryBooks(
  devTestAudiobook: MockAudiobook | null,
): MockAudiobook[] {
  return devTestAudiobook
    ? [devTestAudiobook, ...MOCK_AUDIOBOOKS]
    : MOCK_AUDIOBOOKS;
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
  testingPanel: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 10,
    marginBottom: 12,
  },
  testingTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  testingText: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  testingActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  divider: { height: 1, backgroundColor: colors.border },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    fontSize: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoLabel: { color: colors.muted, fontSize: 12, width: 44 },
  infoValue: { color: colors.text, fontSize: 12, flex: 1 },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  primaryLabel: { color: colors.text, fontSize: 14, fontWeight: '600' },
  buttonDisabled: { opacity: 0.6 },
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
  emptyState: { alignItems: 'center', gap: 12, marginTop: 32 },
  empty: { color: colors.muted, textAlign: 'center' },
});
