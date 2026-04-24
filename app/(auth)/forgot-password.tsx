import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../../constants/theme';

export default function ForgotPasswordScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>
        Password reset is not wired in the MVP. Hook this screen to your email
        provider or magic-link flow on the backend when you are ready.
      </Text>
      <Link href="/login" style={styles.link}>
        <Text style={styles.linkText}>Back to sign in</Text>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: 24,
    gap: 16,
    justifyContent: 'center',
  },
  text: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  link: { alignSelf: 'center' },
  linkText: { color: colors.accent, fontSize: 15 },
});
