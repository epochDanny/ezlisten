import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { FilterAction, FilterCategory, MockAudiobook } from '../types/models';

const ALL_CATEGORIES: FilterCategory[] = [
  'profanity',
  'sexual_content',
  'violence',
  'substance_use',
  'religious_profanity',
];

function defaultCategoryMap(): Record<FilterCategory, boolean> {
  return ALL_CATEGORIES.reduce(
    (acc, c) => {
      acc[c] = true;
      return acc;
    },
    {} as Record<FilterCategory, boolean>,
  );
}

interface AppState {
  isAuthenticated: boolean;
  userEmail: string | null;
  accessToken: string | null;
  devApiBaseUrlOverride: string | null;
  devTestAudiobook: MockAudiobook | null;
  selectedAudiobookId: string | null;
  /** Position in ms for the currently selected book (local resume). */
  playbackPositionMs: number;
  enabledCategories: Record<FilterCategory, boolean>;
  /** Global behavior for enabled tags in MVP (per spec: user picks mute/skip/bleep). */
  filterAction: FilterAction;
  login: (email: string, token?: string | null) => void;
  logout: () => void;
  setAccessToken: (token: string | null) => void;
  setDevApiBaseUrlOverride: (url: string | null) => void;
  setDevTestAudiobook: (book: MockAudiobook | null) => void;
  setSelectedAudiobookId: (id: string | null) => void;
  setPlaybackPositionMs: (ms: number) => void;
  setCategoryEnabled: (category: FilterCategory, enabled: boolean) => void;
  setFilterAction: (action: FilterAction) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      userEmail: null,
      accessToken: null,
      devApiBaseUrlOverride: null,
      devTestAudiobook: null,
      selectedAudiobookId: null,
      playbackPositionMs: 0,
      enabledCategories: defaultCategoryMap(),
      filterAction: 'skip',
      login: (email, token = null) =>
        set({
          isAuthenticated: true,
          userEmail: email,
          accessToken: token,
        }),
      logout: () =>
        set({
          isAuthenticated: false,
          userEmail: null,
          accessToken: null,
          selectedAudiobookId: null,
        }),
      setAccessToken: (token) => set({ accessToken: token }),
      setDevApiBaseUrlOverride: (url) =>
        set({ devApiBaseUrlOverride: url?.trim() ? url.trim() : null }),
      setDevTestAudiobook: (book) => set({ devTestAudiobook: book }),
      setSelectedAudiobookId: (id) => set({ selectedAudiobookId: id }),
      setPlaybackPositionMs: (ms) => set({ playbackPositionMs: ms }),
      setCategoryEnabled: (category, enabled) =>
        set((s) => ({
          enabledCategories: { ...s.enabledCategories, [category]: enabled },
        })),
      setFilterAction: (action) => set({ filterAction: action }),
    }),
    {
      name: 'ezlisten-app',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        isAuthenticated: s.isAuthenticated,
        userEmail: s.userEmail,
        accessToken: s.accessToken,
        devApiBaseUrlOverride: s.devApiBaseUrlOverride,
        devTestAudiobook: s.devTestAudiobook,
        selectedAudiobookId: s.selectedAudiobookId,
        playbackPositionMs: s.playbackPositionMs,
        enabledCategories: s.enabledCategories,
        filterAction: s.filterAction,
      }),
    },
  ),
);
