import { Audio } from 'expo-av';
import { useEffect, useRef } from 'react';
import TrackPlayer, { State, usePlaybackState } from 'react-native-track-player';

import type { FilterAction, FilterCategory, MockFilterTag } from '../types/models';

/** Short tone for bleep overlay (main narration is ducked via volume 0). */
const BLEEP_URI =
  'https://actions.google.com/sounds/v1/alarms/beep_short.ogg';

type Options = {
  enabledCategories: Record<FilterCategory, boolean>;
  filterAction: FilterAction;
  tags: MockFilterTag[];
};

export function usePlaybackFilters(positionMs: number, options: Options) {
  const { enabledCategories, filterAction, tags } = options;
  const playbackState = usePlaybackState();
  const isPlaying = playbackState.state === State.Playing;
  const insideRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const applicable = tags.filter((t) => enabledCategories[t.category]);
      const active = applicable.find(
        (t) => positionMs >= t.startMs && positionMs <= t.endMs,
      );

      if (!isPlaying) {
        insideRef.current = null;
        await TrackPlayer.setVolume(1);
        return;
      }

      if (active) {
        if (filterAction === 'skip') {
          insideRef.current = null;
          await TrackPlayer.seekTo(active.endMs / 1000 + 0.05);
          await TrackPlayer.setVolume(1);
          return;
        }

        if (filterAction === 'mute') {
          insideRef.current = active.id;
          await TrackPlayer.setVolume(0);
          return;
        }

        if (filterAction === 'bleep') {
          if (insideRef.current !== active.id) {
            insideRef.current = active.id;
            try {
              await Audio.setAudioModeAsync({
                playsInSilentModeIOS: true,
                staysActiveInBackground: true,
                shouldDuckAndroid: true,
              });
              const { sound } = await Audio.Sound.createAsync(
                { uri: BLEEP_URI },
                { shouldPlay: true, volume: 0.35 },
              );
              if (cancelled) {
                void sound.unloadAsync();
                return;
              }
              sound.setOnPlaybackStatusUpdate((st) => {
                if (st.isLoaded && st.didJustFinish) {
                  void sound.unloadAsync();
                }
              });
            } catch {
              /* ignore */
            }
          }
          await TrackPlayer.setVolume(0);
          return;
        }
      }

      insideRef.current = null;
      await TrackPlayer.setVolume(1);
    })();

    return () => {
      cancelled = true;
    };
  }, [
    positionMs,
    filterAction,
    isPlaying,
    tags.map((t) => t.id).join(','),
    enabledCategories.profanity,
    enabledCategories.sexual_content,
    enabledCategories.violence,
    enabledCategories.substance_use,
    enabledCategories.religious_profanity,
  ]);
}
