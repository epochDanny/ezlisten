import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
} from 'react-native';

import { DevApiSettings } from '../../components/DevApiSettings';
import { colors } from '../../constants/theme';
import { getApiBaseUrl, getApiConnectionHelp } from '../../lib/api';
import { loginRequest } from '../../lib/authApi';
import { useAppStore } from '../../stores/useAppStore';

export default function LoginScreen() {
  const router = useRouter();
  const login = useAppStore((s) => s.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    try {
      setLoading(true);
      const base = getApiBaseUrl();
      if (base) {
        const res = await loginRequest(email.trim(), password);
        login(res.email, res.token);
      } else {
        login(email.trim() || 'demo@ezlisten.dev', null);
      }
      router.replace('/library');
    } catch (e) {
      Alert.alert(
        'Sign in failed',
        `${e instanceof Error ? e.message : 'Unknown error'}\n\n${getApiConnectionHelp()}`,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.lead}>
        Sign in to sync library and playback when your backend is running. Without
        an API URL, you can still use the local demo library.
      </Text>
      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor={colors.muted}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      <Pressable
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={() => void onSubmit()}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color={colors.text} />
        ) : (
          <Text style={styles.buttonLabel}>Sign in</Text>
        )}
      </Pressable>
      <Link href="/register" style={styles.link}>
        <Text style={styles.linkText}>Create an account</Text>
      </Link>
      <Link href="/forgot-password" style={styles.link}>
        <Text style={styles.linkText}>Forgot password</Text>
      </Link>
      <DevApiSettings />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  container: {
    flexGrow: 1,
    padding: 24,
    gap: 12,
    justifyContent: 'center',
  },
  lead: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.text,
    fontSize: 16,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonLabel: { color: colors.text, fontSize: 16, fontWeight: '600' },
  link: { marginTop: 8, alignSelf: 'center' },
  linkText: { color: colors.accent, fontSize: 15 },
});
