import TrackPlayer from 'react-native-track-player';

import { PlaybackService } from './playbackService';

TrackPlayer.registerPlaybackService(() => PlaybackService);
