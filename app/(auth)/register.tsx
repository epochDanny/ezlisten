import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { colors } from '../../constants/theme';
import { getApiBaseUrl } from '../../lib/api';
import { loginRequest, registerRequest } from '../../lib/authApi';
import { useAppStore } from '../../stores/useAppStore';

export default function RegisterScreen() {
  const router = useRouter();
  const login = useAppStore((s) => s.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    const base = getApiBaseUrl();
    if (!base) {
      Alert.alert(
        'Backend URL required',
        'Set EXPO_PUBLIC_API_URL in your environment (e.g. http://YOUR_IP:3000) to create an account.',
      );
      return;
    }
    try {
      setLoading(true);
      await registerRequest(email.trim(), password);
      const res = await loginRequest(email.trim(), password);
      login(res.email, res.token);
      router.replace('/library');
    } catch (e) {
      Alert.alert(
        'Registration failed',
        e instanceof Error ? e.message : 'Unknown error',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.lead}>
        Accounts are stored on your ezlisten backend. Use a strong password.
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
          <Text style={styles.buttonLabel}>Register</Text>
        )}
      </Pressable>
      <Link href="/login" style={styles.link}>
        <Text style={styles.linkText}>Already have an account? Sign in</Text>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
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
