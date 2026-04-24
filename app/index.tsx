import { Redirect } from 'expo-router';

import { useAppStore } from '../stores/useAppStore';

export default function Index() {
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  if (isAuthenticated) {
    return <Redirect href="/library" />;
  }
  return <Redirect href="/login" />;
}
