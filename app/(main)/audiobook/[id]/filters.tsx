import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { colors } from '../../../../constants/theme';
import { getApiBaseUrl } from '../../../../lib/api';
import { putFilterPreferences } from '../../../../lib/authApi';
import { useAppStore } from '../../../../stores/useAppStore';
import type { FilterAction, FilterCategory } from '../../../../types/models';

const CATEGORY_LABELS: Record<FilterCategory, string> = {
  profanity: 'Profanity',
  sexual_content: 'Sexual content',
  violence: 'Violence',
  substance_use: 'Substance use',
  religious_profanity: 'Religious profanity',
};

const ACTIONS: FilterAction[] = ['mute', 'skip', 'bleep'];

export default function FilterSettingsScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const token = useAppStore((s) => s.accessToken);
  const enabledCategories = useAppStore((s) => s.enabledCategories);
  const filterAction = useAppStore((s) => s.filterAction);
  const setCategoryEnabled = useAppStore((s) => s.setCategoryEnabled);
  const setFilterAction = useAppStore((s) => s.setFilterAction);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!getApiBaseUrl() || !token) return;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => {
      void putFilterPreferences(token, {
        enabledCategories: { ...enabledCategories },
        filterAction,
      });
    }, 600);
    return () => {
      if (syncTimer.current) clearTimeout(syncTimer.current);
    };
  }, [enabledCategories, filterAction, token]);

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Categories</Text>
      <Text style={styles.help}>
        Only enabled categories apply to tagged timestamps for this session.
      </Text>
      {(Object.keys(CATEGORY_LABELS) as FilterCategory[]).map((key) => (
        <View key={key} style={styles.row}>
          <Text style={styles.label}>{CATEGORY_LABELS[key]}</Text>
          <Switch
            value={enabledCategories[key]}
            onValueChange={(v) => setCategoryEnabled(key, v)}
            trackColor={{ false: colors.border, true: colors.accent }}
            thumbColor={colors.text}
          />
        </View>
      ))}
      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Behavior</Text>
      <Text style={styles.help}>
        Default behavior saved to your preferences. Backend tags decide the
        exact action during playback.
      </Text>
      <View style={styles.actions}>
        {ACTIONS.map((a) => (
          <Pressable
            key={a}
            style={[
              styles.actionChip,
              filterAction === a && styles.actionChipActive,
            ]}
            onPress={() => setFilterAction(a)}
          >
            <Text
              style={[
                styles.actionLabel,
                filterAction === a && styles.actionLabelActive,
              ]}
            >
              {a.charAt(0).toUpperCase() + a.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.spacer} />
      <Text style={styles.footer}>
        Book: {id ?? '—'} · Preferences sync to the backend when
        EXPO_PUBLIC_API_URL and an access token are set.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: 20,
    gap: 8,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  help: { color: colors.muted, fontSize: 13, lineHeight: 18, marginBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  label: { color: colors.text, fontSize: 16 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
  },
  actionChipActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
  },
  actionLabel: { color: colors.text, fontSize: 14 },
  actionLabelActive: { fontWeight: '700' },
  spacer: { flex: 1, minHeight: 16 },
  footer: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
  },
});
