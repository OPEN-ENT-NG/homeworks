/**
 * Notebook sharing rights helpers.
 *
 * The `/homeworks/get/:id` payload exposes share rights as raw entcore actions,
 * keyed by `<controller>|<method>` (e.g.
 * "fr-wseduc-homeworks-controllers-HomeworksController|modifyEntry"), NOT as the
 * normalized role names ("homeworks.contrib" / "homeworks.manager"). A share can
 * target a user (`userId`) or a group/class (`groupId`).
 *
 * The "read" share role grants only the actions below; any other granted action
 * means the share is a contributor or manager one. Deriving edit rights from the
 * *absence* of write actions (rather than hard-coding contrib/manager method
 * names) keeps this resilient to share-role changes on the backend.
 */
const READ_ONLY_ACTIONS = new Set([
  'getHomework',
  'listRights',
  'getEntryStatus',
  'updateEntryStatus',
]);

type ShareEntry = Record<string, unknown>;

interface ShareUser {
  userId?: string;
  groupsIds?: string[];
}

const methodOf = (actionKey: string): string | null => {
  const sep = actionKey.indexOf('|');
  return sep === -1 ? null : actionKey.slice(sep + 1);
};

/** A share entry grants editing if it carries any non read-only action. */
const grantsEdit = (share: ShareEntry): boolean =>
  Object.entries(share).some(([key, value]) => {
    if (value !== true) return false;
    const method = methodOf(key);
    return method !== null && !READ_ONLY_ACTIONS.has(method);
  });

/**
 * Whether the user can contribute to the notebook (create/edit/delete entries),
 * based on a contributor or manager share granted directly or via one of their
 * groups. Does not account for ownership — handle that separately.
 */
export const canContribute = (
  shared: ShareEntry[] | undefined,
  user: ShareUser | null | undefined,
): boolean => {
  if (!shared || !user) return false;
  const groups = new Set(user.groupsIds ?? []);
  return shared.some((share) => {
    const matchesUser = !!user.userId && share['userId'] === user.userId;
    const matchesGroup =
      typeof share['groupId'] === 'string' && groups.has(share['groupId']);
    return (matchesUser || matchesGroup) && grantsEdit(share);
  });
};
