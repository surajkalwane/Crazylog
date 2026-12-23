import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCalendarGrid,
  buildYearGrid,
  calculateStreaks,
  computeActivityCorrelations,
  computeEmotionCounts,
  computeMonthStats,
  computeMoodDistribution,
  computeYearRecap,
  countWords,
  filterEntries,
  getEntryPhotos,
  sanitizeEntries,
  sanitizeImportPayload,
  validateEntryDraft,
} from './journalLogic';
import type { ActivityTag, JournalEntry } from '../types/journal';

function makeEntry(overrides: Partial<JournalEntry> & { date: string; mood: JournalEntry['mood'] }): JournalEntry {
  return {
    tagIds: [],
    note: '',
    gratitude: '',
    energy: 3,
    sleepHours: 7,
    waterCups: 5,
    updatedAt: '2026-12-20T00:00:00.000Z',
    ...overrides,
  };
}

test('buildCalendarGrid produces complete Sunday-to-Saturday weeks for December 2026', () => {
  const grid = buildCalendarGrid(2026, 11);
  assert.equal(grid.length % 7, 0);
  assert.equal(grid.length, 35);
  const currentMonthCells = grid.filter((c) => c.isCurrentMonth);
  assert.equal(currentMonthCells.length, 31);
  assert.equal(currentMonthCells[0].dateKey, '2026-12-01');
  assert.equal(currentMonthCells[30].dateKey, '2026-12-31');
});

test('buildYearGrid returns 12 months and 365 days for 2026', () => {
  const year = buildYearGrid(2026);
  assert.equal(year.length, 12);
  const totalDays = year.reduce((sum, m) => sum + m.days.length, 0);
  assert.equal(totalDays, 365);
  assert.equal(year[0].days[0].dateKey, '2026-01-01');
  assert.equal(year[11].days[30].dateKey, '2026-12-31');
});

test('calculateStreaks handles today logged, yesterday logged, gaps, and empty input', () => {
  assert.deepEqual(calculateStreaks([], '2026-12-20'), { current: 0, longest: 0 });

  const yesterdayStreak = [
    makeEntry({ date: '2026-12-19', mood: 'good' }),
    makeEntry({ date: '2026-12-18', mood: 'radiant' }),
    makeEntry({ date: '2026-12-17', mood: 'okay' }),
    makeEntry({ date: '2026-12-10', mood: 'low' }),
    makeEntry({ date: '2026-12-09', mood: 'good' }),
    makeEntry({ date: '2026-12-08', mood: 'good' }),
    makeEntry({ date: '2026-12-07', mood: 'radiant' }),
  ];
  assert.deepEqual(calculateStreaks(yesterdayStreak, '2026-12-20'), {
    current: 3,
    longest: 4,
  });

  const brokenStreak = [
    makeEntry({ date: '2026-12-18', mood: 'good' }),
    makeEntry({ date: '2026-12-17', mood: 'good' }),
  ];
  assert.deepEqual(calculateStreaks(brokenStreak, '2026-12-20'), {
    current: 0,
    longest: 2,
  });
});

test('computeMonthStats calculates average mood, dominant mood, and word count', () => {
  const entries = [
    makeEntry({ date: '2026-12-19', mood: 'radiant', note: 'One two three', gratitude: 'Sunny sky' }),
    makeEntry({ date: '2026-12-18', mood: 'good', note: 'Four five' }),
    makeEntry({ date: '2026-12-17', mood: 'good', note: 'Six' }),
    makeEntry({ date: '2026-11-30', mood: 'rough', note: 'Ignored previous month' }),
  ];
  const stats = computeMonthStats(entries, '2026-12');
  assert.equal(stats.entryCount, 3);
  assert.equal(stats.dominantMood, 'good');
  assert.equal(stats.averageMood, 4.3);
  assert.equal(stats.totalWords, 8);
});

test('computeMoodDistribution returns counts and percentages for all 5 moods', () => {
  const entries = [
    makeEntry({ date: '2026-12-19', mood: 'radiant' }),
    makeEntry({ date: '2026-12-18', mood: 'radiant' }),
    makeEntry({ date: '2026-12-17', mood: 'okay' }),
    makeEntry({ date: '2026-12-16', mood: 'rough' }),
  ];
  const dist = computeMoodDistribution(entries);
  assert.equal(dist.length, 5);
  assert.equal(dist.find((d) => d.mood === 'radiant')?.percentage, 50);
  assert.equal(dist.find((d) => d.mood === 'good')?.count, 0);
  assert.equal(dist.find((d) => d.mood === 'okay')?.percentage, 25);
});

test('computeActivityCorrelations ranks tags by average mood score', () => {
  const tags: ActivityTag[] = [
    { id: 'walk', label: 'Walk', category: 'Self-Care', iconName: 'Footprints' },
    { id: 'work', label: 'Work', category: 'Life', iconName: 'Briefcase' },
  ];
  const entries = [
    makeEntry({ date: '2026-12-19', mood: 'radiant', tagIds: ['walk', 'walk'] }),
    makeEntry({ date: '2026-12-18', mood: 'good', tagIds: ['walk', 'work'] }),
    makeEntry({ date: '2026-12-17', mood: 'low', tagIds: ['work'] }),
  ];
  const result = computeActivityCorrelations(entries, tags);
  assert.equal(result.length, 2);
  assert.equal(result[0].tag.id, 'walk');
  assert.equal(result[0].averageMood, 4.5);
  assert.equal(result[0].count, 2);
  assert.equal(result[1].tag.id, 'work');
  assert.equal(result[1].averageMood, 3);
});

test('computeEmotionCounts and computeYearRecap aggregate emotions, best days, and comparisons', () => {
  const tags: ActivityTag[] = [
    { id: 'walk', label: 'Walk', category: 'Self-Care', iconName: 'Footprints' },
  ];
  const entries = [
    makeEntry({ date: '2026-12-19', mood: 'radiant', emotions: ['calm', 'grateful'], isBestDay: true, tagIds: ['walk'], note: 'Best walk' }),
    makeEntry({ date: '2026-12-18', mood: 'rough', emotions: ['stressed'], note: 'Hard day' }),
    makeEntry({ date: '2025-12-19', mood: 'good', emotions: ['cozy'] }),
  ];
  const emotionCounts = computeEmotionCounts(entries);
  assert.equal(emotionCounts.length, 4);
  const recap = computeYearRecap(entries, tags, 2026);
  assert.equal(recap.entryCount, 2);
  assert.equal(recap.bestDays.length, 1);
  assert.equal(recap.brightestDay?.date, '2026-12-19');
  assert.equal(recap.toughestDay?.date, '2026-12-18');
  assert.equal(recap.topActivities[0]?.tag.id, 'walk');
});

test('filterEntries matches search query, emotions, mood, activity tag, and bestOnly', () => {
  const entries = [
    makeEntry({ date: '2026-12-19', mood: 'radiant', emotions: ['inspired'], isBestDay: true, tagIds: ['walk'], note: 'Morning run in the park' }),
    makeEntry({ date: '2026-12-18', mood: 'good', tagIds: ['reading'], note: 'Cozy book evening' }),
    makeEntry({ date: '2026-12-17', mood: 'radiant', tagIds: ['cooking'], note: 'Baked fresh bread' }),
  ];
  assert.equal(filterEntries(entries, { query: 'morning run', mood: 'all', tagId: 'all' }).length, 1);
  assert.equal(filterEntries(entries, { query: 'inspired', mood: 'all', tagId: 'all' }).length, 1);
  assert.equal(filterEntries(entries, { query: '', mood: 'radiant', tagId: 'all' }).length, 2);
  assert.equal(filterEntries(entries, { query: '', mood: 'radiant', tagId: 'cooking' }).length, 1);
  assert.equal(filterEntries(entries, { query: '', mood: 'all', tagId: 'all', bestOnly: true }).length, 1);
});

test('validateEntryDraft validates mood, emotions, multi-photos, and clamps metrics', () => {
  const invalid = validateEntryDraft({
    date: '2026-12-20',
    mood: null,
    emotions: [],
    tagIds: [],
    note: 'Forgot mood',
    gratitude: '',
    energy: 3,
    sleepHours: 7,
    waterCups: 5,
    isBestDay: false,
    photoDataUrls: [],
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.error);

  const valid = validateEntryDraft({
    date: '2026-12-20',
    mood: 'good',
    emotions: ['calm', 'calm', 'nonexistent'],
    tagIds: ['walk', 'walk'],
    note: '  Lovely day  ',
    gratitude: 'Tea',
    energy: 9,
    sleepHours: 7.5,
    waterCups: -2,
    isBestDay: true,
    photoDataUrls: ['data:image/jpeg;base64,abc', 'https://ignored.example/x.jpg'],
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.entry?.note, 'Lovely day');
  assert.equal(valid.entry?.energy, 5);
  assert.equal(valid.entry?.waterCups, 0);
  assert.equal(valid.entry?.isBestDay, true);
  assert.deepEqual(valid.entry?.emotions, ['calm']);
  assert.deepEqual(valid.entry?.tagIds, ['walk']);
  assert.deepEqual(valid.entry?.photoDataUrls, ['data:image/jpeg;base64,abc']);
});

test('sanitizeEntries migrates legacy single photoDataUrl and drops corrupted records', () => {
  const entries = sanitizeEntries([
    { date: '2026-12-19', mood: 'good', photoDataUrl: 'data:image/png;base64,xyz' },
    { date: '2026-12-18', mood: 'bogus' },
    null,
  ]);
  assert.equal(entries.length, 1);
  assert.deepEqual(getEntryPhotos(entries[0]), ['data:image/png;base64,xyz']);
});

test('sanitizeImportPayload safely filters malformed records and rejects removed spirit pack', () => {
  const cleaned = sanitizeImportPayload({
    theme: 'midnight',
    moodPack: 'doodles',
    entries: [
      { date: '2026-12-19', mood: 'radiant', note: 'Great', tagIds: ['walk'], isBestDay: true },
      { date: 'bad-date', mood: 'radiant' },
      { date: '2026-12-19', mood: 'low' },
      { date: '2026-12-18', mood: 'ecstatic' },
    ],
    customTags: [{ id: 'garden', label: 'Garden', category: 'Life', iconName: 'Flower2' }],
  });
  assert.ok(cleaned);
  assert.equal(cleaned?.theme, 'dark');
  assert.equal(cleaned?.moodPack, 'doodles');
  assert.equal(cleaned?.entries.length, 1);
  assert.equal(cleaned?.entries[0].isBestDay, true);
  assert.equal(cleaned?.customTags.length, 1);

  const removedPack = sanitizeImportPayload({
    theme: 'matcha',
    moodPack: 'spirit',
    entries: [],
  });
  assert.equal(removedPack?.theme, 'light');
  assert.equal(removedPack?.moodPack, undefined);
  assert.equal(sanitizeImportPayload('not-an-object'), null);
});

test('countWords handles empty and multi-space strings', () => {
  assert.equal(countWords('   '), 0);
  assert.equal(countWords('one  two\nthree'), 3);
});
