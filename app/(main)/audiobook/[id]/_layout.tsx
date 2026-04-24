import { Stack } from 'expo-router';

import { colors } from '../../../../constants/theme';

export default function AudiobookStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { color: colors.text },
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Audiobook' }} />
      <Stack.Screen name="player" options={{ title: 'Now playing' }} />
      <Stack.Screen name="filters" options={{ title: 'Filters' }} />
    </Stack>
  );
}
