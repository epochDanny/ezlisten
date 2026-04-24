export type FilterCategory =
  | 'profanity'
  | 'sexual_content'
  | 'violence'
  | 'substance_use'
  | 'religious_profanity';

export type FilterAction = 'mute' | 'skip' | 'bleep';

export type AudiobookStatus = 'uploaded' | 'processing' | 'ready' | 'failed';

export interface MockAudiobook {
  id: string;
  title: string;
  author: string;
  /** Remote DRM-free sample (public test file — replace with your own hosting for production). */
  audioUrl: string;
  durationMs: number;
  coverImageUrl: string;
  status: AudiobookStatus;
}

export interface MockFilterTag {
  id: string;
  audiobookId: string;
  category: FilterCategory;
  action: FilterAction;
  severity: 1 | 2 | 3;
  startMs: number;
  endMs: number;
  originalText: string;
  replacementText?: string;
}
