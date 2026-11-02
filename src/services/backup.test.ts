import { describe, expect, it } from 'vitest';
import { countBackup, formatBytes, parseBackup, type BackupFile } from '@/services/backup';

const emptyBackup: BackupFile = {
  schema: 'fazat-akhook-backup',
  version: 1,
  exportedAt: '2026-01-10T08:00:00.000Z',
  data: {
    recipes: [],
    favorites: [],
    journal: [],
    notes: [],
    shoppingLists: [],
    mealPlans: [],
    collections: [],
    progress: [],
  },
};

describe('backup validation', () => {
  it('accepts a well-formed backup', () => {
    const result = parseBackup(JSON.stringify(emptyBackup));
    expect(result.ok).toBe(true);
    expect(result.backup?.schema).toBe('fazat-akhook-backup');
    if (result.backup) expect(countBackup(result.backup).recipes).toBe(0);
  });

  it('rejects empty, malformed and foreign files', () => {
    expect(parseBackup('').ok).toBe(false);
    expect(parseBackup('{not json').ok).toBe(false);
    expect(parseBackup(JSON.stringify({ ...emptyBackup, schema: 'something-else' })).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ ...emptyBackup, data: { recipes: 'nope' } })).ok).toBe(false);
  });

  it('formats storage sizes in Arabic', () => {
    expect(formatBytes(0)).toBe('٠ بايت');
    expect(formatBytes(1024)).toBe('1.0 ك.ب');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 م.ب');
  });
});
