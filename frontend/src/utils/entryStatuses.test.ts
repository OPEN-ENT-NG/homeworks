import { describe, expect, it } from 'vitest';
import type { EntryStatus } from '~/models';
import { getLatestEntryStatusMap } from './entryStatuses';

function status(
  userId: string,
  finished: boolean,
  modified?: number,
): EntryStatus {
  return {
    entryId: 'entry',
    homeworkId: 'homework',
    userId,
    userName: `${userId} name`,
    finished,
    modified: modified === undefined ? null : { $date: modified },
  };
}

describe('getLatestEntryStatusMap', () => {
  it('uses the latest update regardless of response order or user', () => {
    const older = status('child', true, 100);
    const newer = status('relative', false, 200);
    expect(getLatestEntryStatusMap([older, newer]).get('entry')).toEqual(newer);
    expect(getLatestEntryStatusMap([newer, older]).get('entry')).toEqual(newer);
  });

  it('allows a child to finish an entry after a relative updates it', () => {
    expect(
      getLatestEntryStatusMap([
        status('child', true, 200),
        status('relative', false, 100),
      ]).get('entry')?.finished,
    ).toBe(true);
  });

  it('prefers dated updates over legacy records', () => {
    expect(
      getLatestEntryStatusMap([
        status('child', true, 100),
        status('relative', false),
      ]).get('entry')?.finished,
    ).toBe(true);
  });

  it('preserves last-record behavior for undated or equal-date statuses', () => {
    expect(
      getLatestEntryStatusMap([
        status('child', true),
        status('relative', false),
      ]).get('entry')?.finished,
    ).toBe(false);
    expect(
      getLatestEntryStatusMap([
        status('child', true, 100),
        status('relative', false, 100),
      ]).get('entry')?.finished,
    ).toBe(false);
  });

  it('keeps separate entries independent and handles empty responses', () => {
    const other = { ...status('child', false, 200), entryId: 'other' };
    const first = status('child', true, 100);
    expect(getLatestEntryStatusMap([first, other])).toEqual(
      new Map([
        ['entry', first],
        ['other', other],
      ]),
    );
    expect(getLatestEntryStatusMap([]).size).toBe(0);
  });

  it('keeps the updater name and date from the winning status together', () => {
    const latest = getLatestEntryStatusMap([
      status('relative', false, 200),
      status('child', true, 100),
    ]).get('entry');
    expect(latest).toMatchObject({
      finished: false,
      userName: 'relative name',
      modified: { $date: 200 },
    });
  });
});
