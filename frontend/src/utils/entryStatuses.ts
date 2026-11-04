import type { EntryStatus } from '~/models';

export function getLatestEntryStatusMap(
  statuses: EntryStatus[],
): Map<string, EntryStatus> {
  const latestStatuses = new Map<string, EntryStatus>();
  for (const status of statuses) {
    const current = latestStatuses.get(status.entryId);
    if (
      !current ||
      (status.modified?.$date ?? 0) >= (current.modified?.$date ?? 0)
    ) {
      latestStatuses.set(status.entryId, status);
    }
  }
  return latestStatuses;
}
