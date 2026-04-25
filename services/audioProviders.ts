import { Audio } from 'expo-av';

export interface AudioProvider {
  loadBook(bookId: string): Promise<void>;
  play(): Promise<void>;
  pause(): Promise<void>;
  seekTo(ms: number): Promise<void>;
  getPosition(): Promise<number>;
  getDuration(): Promise<number>;
  isPlaying(): Promise<boolean>;
  setVolume(volume: number): Promise<void>;
  supportsDirectPlayback: boolean;
  supportsExternalSync: boolean;
}

export interface AudioProviderBook {
  id: string;
  title: string;
  author: string;
  audioUrl: string;
  coverImageUrl?: string;
}

export type AudioBookResolver = (
  bookId: string,
) => AudioProviderBook | null | undefined | Promise<AudioProviderBook | null | undefined>;

abstract class ExpoAvAudioProvider implements AudioProvider {
  abstract supportsDirectPlayback: boolean;
  abstract supportsExternalSync: boolean;
  private sound: Audio.Sound | null = null;

  protected constructor(private readonly resolveBook: AudioBookResolver) {}

  async loadBook(bookId: string): Promise<void> {
    const book = await this.resolveBook(bookId);
    if (!book?.audioUrl) {
      throw new Error(`No playable audio found for book ${bookId}`);
    }

    const audioUrl = this.resolveAudioUrl(book.audioUrl);
    logAudio('load:start', {
      bookId,
      provider: this.constructor.name,
      audioUrl,
    });

    await this.sound?.unloadAsync();
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
      shouldDuckAndroid: true,
    });

    const { sound } = await Audio.Sound.createAsync(
      { uri: audioUrl },
      { shouldPlay: false },
    );
    this.sound = sound;
    const status = await sound.getStatusAsync();
    logAudio('load:complete', summarizeStatus(status));
  }

  async play(): Promise<void> {
    logAudio('play');
    await this.requireSound().playAsync();
  }

  async pause(): Promise<void> {
    logAudio('pause');
    await this.requireSound().pauseAsync();
  }

  async seekTo(ms: number): Promise<void> {
    logAudio('seek', { ms });
    await this.requireSound().setPositionAsync(Math.max(0, ms));
  }

  async getPosition(): Promise<number> {
    const status = await this.requireSound().getStatusAsync();
    return status.isLoaded ? status.positionMillis : 0;
  }

  async getDuration(): Promise<number> {
    const status = await this.requireSound().getStatusAsync();
    return status.isLoaded ? (status.durationMillis ?? 0) : 0;
  }

  async isPlaying(): Promise<boolean> {
    const status = await this.requireSound().getStatusAsync();
    return status.isLoaded ? status.isPlaying : false;
  }

  async setVolume(volume: number): Promise<void> {
    await this.requireSound().setVolumeAsync(clampVolume(volume));
  }

  protected resolveAudioUrl(audioUrl: string): string {
    return audioUrl;
  }

  private requireSound(): Audio.Sound {
    if (!this.sound) {
      throw new Error('No audio loaded');
    }
    return this.sound;
  }
}

export class LocalFileAudioProvider extends ExpoAvAudioProvider {
  supportsDirectPlayback = true;
  supportsExternalSync = false;

  constructor(resolveBook: AudioBookResolver) {
    super(resolveBook);
  }

  protected override resolveAudioUrl(audioUrl: string): string {
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(audioUrl)) {
      return audioUrl;
    }
    return `file://${audioUrl}`;
  }
}

export class RemoteLicensedAudioProvider extends ExpoAvAudioProvider {
  supportsDirectPlayback = true;
  supportsExternalSync = false;

  constructor(resolveBook: AudioBookResolver) {
    super(resolveBook);
  }
}

export class MockExternalProvider implements AudioProvider {
  supportsDirectPlayback = false;
  supportsExternalSync = true;

  private loadedBookId: string | null = null;
  private positionMs = 0;
  private startedAtMs: number | null = null;
  private volume = 1;

  async loadBook(bookId: string): Promise<void> {
    this.loadedBookId = bookId;
    this.positionMs = 0;
    this.startedAtMs = null;
  }

  async play(): Promise<void> {
    this.assertLoaded();
    if (this.startedAtMs === null) {
      this.startedAtMs = Date.now();
    }
  }

  async pause(): Promise<void> {
    this.positionMs = await this.getPosition();
    this.startedAtMs = null;
  }

  async seekTo(ms: number): Promise<void> {
    this.assertLoaded();
    this.positionMs = Math.max(0, ms);
    if (this.startedAtMs !== null) {
      this.startedAtMs = Date.now();
    }
  }

  async getPosition(): Promise<number> {
    this.assertLoaded();
    if (this.startedAtMs === null) {
      return this.positionMs;
    }
    return this.positionMs + Date.now() - this.startedAtMs;
  }

  async getDuration(): Promise<number> {
    this.assertLoaded();
    return 0;
  }

  async isPlaying(): Promise<boolean> {
    this.assertLoaded();
    return this.startedAtMs !== null;
  }

  async setVolume(volume: number): Promise<void> {
    this.volume = clampVolume(volume);
  }

  getVolume(): number {
    return this.volume;
  }

  private assertLoaded(): void {
    if (!this.loadedBookId) {
      throw new Error('No book loaded in external provider');
    }
  }
}

export function createAudioProviderForBook(book: AudioProviderBook): AudioProvider {
  const resolveBook: AudioBookResolver = (bookId) =>
    book.id === bookId ? book : null;

  if (isLocalAudioUrl(book.audioUrl)) {
    return new LocalFileAudioProvider(resolveBook);
  }

  if (book.audioUrl.startsWith('mock-external://')) {
    return new MockExternalProvider();
  }

  return new RemoteLicensedAudioProvider(resolveBook);
}

function isLocalAudioUrl(audioUrl: string): boolean {
  return (
    audioUrl.startsWith('file://') ||
    audioUrl.startsWith('content://') ||
    audioUrl.startsWith('/')
  );
}

function clampVolume(volume: number): number {
  if (!Number.isFinite(volume)) return 1;
  return Math.min(1, Math.max(0, volume));
}

function logAudio(event: string, data?: unknown): void {
  if (!__DEV__) return;
  if (data === undefined) {
    console.log(`[ezlisten:audio] ${event}`);
    return;
  }
  console.log(`[ezlisten:audio] ${event}`, data);
}

function summarizeStatus(status: Awaited<ReturnType<Audio.Sound['getStatusAsync']>>) {
  if (!status.isLoaded) {
    return {
      isLoaded: false,
      error: 'error' in status ? status.error : undefined,
    };
  }

  return {
    isLoaded: true,
    durationMillis: status.durationMillis,
    positionMillis: status.positionMillis,
    isPlaying: status.isPlaying,
    uri: status.uri,
  };
}
