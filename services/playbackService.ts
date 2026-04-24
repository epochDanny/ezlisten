import TrackPlayer, { Event } from 'react-native-track-player';

export async function PlaybackService() {
  TrackPlayer.addEventListener(Event.RemotePlay, () => {
    void TrackPlayer.play();
  });
  TrackPlayer.addEventListener(Event.RemotePause, () => {
    void TrackPlayer.pause();
  });
  TrackPlayer.addEventListener(Event.RemoteJumpBackward, async (e) => {
    const pos = await TrackPlayer.getPosition();
    const interval = typeof e.interval === 'number' ? e.interval : 15;
    await TrackPlayer.seekTo(Math.max(0, pos - interval));
  });
  TrackPlayer.addEventListener(Event.RemoteJumpForward, async (e) => {
    const pos = await TrackPlayer.getPosition();
    const dur = await TrackPlayer.getDuration();
    const interval = typeof e.interval === 'number' ? e.interval : 30;
    await TrackPlayer.seekTo(Math.min(dur, pos + interval));
  });
}
