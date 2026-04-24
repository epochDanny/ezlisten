import type {
  FilterAction,
  FilterCategory,
  MockAudiobook,
  MockFilterTag,
} from '../types/models';

export function normalizeAudiobookRow(
  row: Record<string, unknown>,
): MockAudiobook {
  const id = String(row._id ?? row.id ?? '');
  return {
    id,
    title: String(row.title ?? ''),
    author: String(row.author ?? ''),
    audioUrl: String(row.audioFileUrl ?? row.audioUrl ?? ''),
    durationMs: Number(row.durationMs ?? 0),
    coverImageUrl: String(row.coverImageUrl ?? ''),
    status: (row.status as MockAudiobook['status']) ?? 'ready',
  };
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
