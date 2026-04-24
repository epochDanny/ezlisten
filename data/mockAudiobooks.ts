import type { MockAudiobook, MockFilterTag } from '../types/models';

/** ~15s MP3 sample suitable for exercising skip/mute ranges in the MVP. */
const SAMPLE_MP3 =
  'https://download.samplelib.com/mp3/sample-15s.mp3';

export const MOCK_AUDIOBOOKS: MockAudiobook[] = [
  {
    id: 'mock-1',
    title: 'Sample chapter (demo)',
    author: 'ezlisten / SampleLib',
    audioUrl: SAMPLE_MP3,
    durationMs: 15_000,
    coverImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Google_2015_logo.svg/2560px-Google_2015_logo.svg.png',
    status: 'ready',
  },
];

/** Timestamps aligned to the ~15s sample; categories/actions are illustrative only. */
export const MOCK_FILTER_TAGS: MockFilterTag[] = [
  {
    id: 'tag-1',
    audiobookId: 'mock-1',
    category: 'profanity',
    action: 'skip',
    severity: 2,
    startMs: 3000,
    endMs: 5000,
    originalText: '[illustrative]',
  },
  {
    id: 'tag-2',
    audiobookId: 'mock-1',
    category: 'violence',
    action: 'mute',
    severity: 1,
    startMs: 8000,
    endMs: 10_000,
    originalText: '[illustrative]',
  },
  {
    id: 'tag-3',
    audiobookId: 'mock-1',
    category: 'sexual_content',
    action: 'bleep',
    severity: 3,
    startMs: 11_000,
    endMs: 12_500,
    originalText: '[illustrative]',
  },
];

export function getAudiobookById(id: string): MockAudiobook | undefined {
  return MOCK_AUDIOBOOKS.find((a) => a.id === id);
}

export function getFilterTagsForAudiobook(id: string): MockFilterTag[] {
  return MOCK_FILTER_TAGS.filter((t) => t.audiobookId === id);
}
