import type {
  FilterAction,
  FilterCategory,
  MockAudiobook,
  MockFilterTag,
} from '../types/models';
import { getApiBaseUrl } from './api';

export function normalizeAudiobookRow(
  row: Record<string, unknown>,
): MockAudiobook {
  const id = String(row._id ?? row.id ?? '');
  return {
    id,
    title: String(row.title ?? ''),
    author: String(row.author ?? ''),
    audioUrl: normalizeAudioUrl(String(row.audioFileUrl ?? row.audioUrl ?? '')),
    durationMs: Number(row.durationMs ?? 0),
    coverImageUrl: String(row.coverImageUrl ?? ''),
    status: (row.status as MockAudiobook['status']) ?? 'ready',
  };
}

function normalizeAudioUrl(audioUrl: string): string {
  if (!__DEV__ || !audioUrl) return audioUrl;

  try {
    const parsedAudioUrl = new URL(audioUrl);
    const isLoopback =
      parsedAudioUrl.hostname === 'localhost' ||
      parsedAudioUrl.hostname === '127.0.0.1';
    if (!isLoopback) return audioUrl;

    const apiBaseUrl = getApiBaseUrl();
    if (!apiBaseUrl) return audioUrl;

    const parsedApiUrl = new URL(apiBaseUrl);
    parsedAudioUrl.protocol = parsedApiUrl.protocol;
    parsedAudioUrl.hostname = parsedApiUrl.hostname;
    parsedAudioUrl.port = parsedApiUrl.port;
    return parsedAudioUrl.toString();
  } catch {
    return audioUrl;
  }
}

export function normalizeFilterTagRow(row: Record<string, unknown>): MockFilterTag {
  return {
    id: String(row._id ?? row.id ?? ''),
    audiobookId: String(row.audiobookId ?? ''),
    category: row.category as FilterCategory,
    action: row.action as FilterAction,
    severity: row.severity as 1 | 2 | 3,
    startMs: Number(row.startMs ?? 0),
    endMs: Number(row.endMs ?? 0),
    originalText: String(row.originalText ?? ''),
    replacementText:
      row.replacementText === undefined || row.replacementText === null
        ? undefined
        : String(row.replacementText),
  };
}
