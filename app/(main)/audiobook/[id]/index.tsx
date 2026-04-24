import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getFilterTagsForAudiobook } from '../../../../data/mockAudiobooks';
import { colors } from '../../../../constants/theme';
import { useAudiobook } from '../../../../hooks/useAudiobook';
import { useAppStore } from '../../../../stores/useAppStore';

export default function AudiobookDetailScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const router = useRouter();
  const positionMs = useAppStore((s) => s.playbackPositionMs);
  const { book, loading } = useAudiobook(id);

  const tagCount = id ? getFilterTagsForAudiobook(id).length : 0;

  if (loading || !book) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {book.coverImageUrl ? (
        <Image source={{ uri: book.coverImageUrl }} style={styles.cover} />
      ) : (
        <View style={[styles.cover, styles.coverPlaceholder]} />
      )}
      <Text style={styles.title}>{book.title}</Text>
      <Text style={styles.author}>{book.author}</Text>
      <Text style={styles.meta}>
        Resume at {Math.floor(positionMs / 1000)}s · {tagCount} demo filter
        tags
      </Text>
      <Pressable
        style={styles.primary}
        onPress={() => router.push(`/audiobook/${id}/player`)}
      >
        <Text style={styles.primaryLabel}>Play</Text>
      </Pressable>
      <Pressable
        style={styles.secondary}
        onPress={() => router.push(`/audiobook/${id}/filters`)}
      >
        <Text style={styles.secondaryLabel}>Filter settings</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  cover: {
    width: 200,
    height: 200,
    borderRadius: 12,
    marginBottom: 8,
  },
  coverPlaceholder: { backgroundColor: colors.surface },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  author: { color: colors.muted, fontSize: 16 },
  meta: { color: colors.muted, fontSize: 13, textAlign: 'center' },
  primary: {
    marginTop: 12,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 32,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  primaryLabel: { color: colors.text, fontSize: 16, fontWeight: '600' },
  secondary: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 32,
    alignSelf: 'stretch',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  secondaryLabel: { color: colors.text, fontSize: 16 },
});
