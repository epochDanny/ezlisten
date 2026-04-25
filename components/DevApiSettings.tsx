import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors } from '../constants/theme';
import { getApiBaseUrl } from '../lib/api';
import { useAppStore } from '../stores/useAppStore';

export function DevApiSettings() {
  const savedOverride = useAppStore((s) => s.devApiBaseUrlOverride);
  const setOverride = useAppStore((s) => s.setDevApiBaseUrlOverride);
  const [value, setValue] = useState(savedOverride ?? getApiBaseUrl() ?? '');
  const current = getApiBaseUrl();

  if (!__DEV__) return null;

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>Backend connection</Text>
      <Text style={styles.text}>
        Physical Android devices must call the backend on your computer's Wi-Fi
        IP, not the phone's IP or localhost.
      </Text>
      <Text style={styles.label}>Current API</Text>
      <Text style={styles.current} numberOfLines={1}>
        {current ?? 'not configured'}
      </Text>
      <TextInput
        style={styles.input}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        placeholder="http://YOUR_MAC_IP:3000"
        placeholderTextColor={colors.muted}
        value={value}
        onChangeText={setValue}
      />
      <View style={styles.actions}>
        <Pressable
          style={styles.primaryBtn}
          onPress={() => setOverride(value)}
        >
          <Text style={styles.primaryLabel}>Use this API</Text>
        </Pressable>
        <Pressable
          style={styles.outlineBtn}
          onPress={() => {
            setOverride(null);
            setValue('');
          }}
        >
          <Text style={styles.outlineLabel}>Clear</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 8,
  },
  title: { color: colors.text, fontSize: 16, fontWeight: '700' },
  text: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  label: { color: colors.muted, fontSize: 12, marginTop: 2 },
  current: { color: colors.text, fontSize: 12 },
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
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  primaryLabel: { color: colors.text, fontSize: 14, fontWeight: '600' },
  outlineBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  outlineLabel: { color: colors.text, fontSize: 14 },
});
