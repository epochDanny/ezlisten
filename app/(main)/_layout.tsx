import { Stack } from 'expo-router';

import { colors } from '../../constants/theme';

export default function MainLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { color: colors.text },
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="library" options={{ title: 'Library' }} />
      <Stack.Screen name="audiobook/[id]" options={{ headerShown: false }} />
    </Stack>
  );
}
