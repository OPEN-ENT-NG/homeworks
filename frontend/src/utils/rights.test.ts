import { describe, expect, it } from 'vitest';
import { canContribute } from './rights';

const A = 'fr-wseduc-homeworks-controllers-HomeworksController';
const readShare = (over: Record<string, unknown> = {}) => ({
  [`${A}|getHomework`]: true,
  [`${A}|listRights`]: true,
  [`${A}|getEntryStatus`]: true,
  [`${A}|updateEntryStatus`]: true,
  ...over,
});

describe('canContribute', () => {
  const user = { userId: 'u1', groupsIds: ['g1', 'g2'] };

  it('returns false for a read-only share (only read actions)', () => {
    expect(canContribute([readShare({ userId: 'u1' })], user)).toBe(false);
  });

  it('returns true for a contributor share (has a write action)', () => {
    const share = readShare({ userId: 'u1', [`${A}|modifyEntry`]: true });
    expect(canContribute([share], user)).toBe(true);
  });

  it('returns true for a manager share (has manage actions)', () => {
    const share = readShare({ userId: 'u1', [`${A}|deleteHomeworks`]: true });
    expect(canContribute([share], user)).toBe(true);
  });

  it('detects an edit share granted via one of the user groups', () => {
    const share = readShare({ groupId: 'g2', [`${A}|modifyEntry`]: true });
    expect(canContribute([share], user)).toBe(true);
  });

  it('ignores edit shares that target another user/group', () => {
    const share = readShare({
      userId: 'someone-else',
      [`${A}|modifyEntry`]: true,
    });
    expect(canContribute([share], user)).toBe(false);
    const groupShare = readShare({ groupId: 'g9', [`${A}|modifyEntry`]: true });
    expect(canContribute([groupShare], user)).toBe(false);
  });

  it('ignores actions set to false', () => {
    const share = readShare({ userId: 'u1', [`${A}|modifyEntry`]: false });
    expect(canContribute([share], user)).toBe(false);
  });

  it('handles missing shared array or user', () => {
    expect(canContribute(undefined, user)).toBe(false);
    expect(canContribute([readShare({ userId: 'u1' })], null)).toBe(false);
  });
});
