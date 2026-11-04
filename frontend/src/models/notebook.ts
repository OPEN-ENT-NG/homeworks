/** Days of the week for repeat patterns */
export enum DayOfWeek {
  M = 'M',
  Tu = 'Tu',
  W = 'W',
  Th = 'Th',
  F = 'F',
  Sa = 'Sa',
}

/** Repeat pattern configuration */
export interface RepeatPattern {
  /** Interval between occurrences (1 = weekly, 2 = bi-weekly) */
  paceSize: number;
  /** Days of the week */
  days: DayOfWeek[];
}

/** A repeat schedule for entries */
export interface Repeat {
  /** Unique identifier */
  id: string;
  /** End date (YYYY-MM-DD), inclusive */
  endDate: string;
  /** Pattern configuration */
  pattern: RepeatPattern;
}

/** A single entry (activity) within a day */
export interface Entry {
  /** Unique identifier */
  _id: string;
  /** Short title (subject/course name) */
  title?: string;
  /** Detailed content (HTML/text) */
  value: string;
  /** Reference to the repeat pattern (if recurring) */
  repeatId?: string;
}

/** A day containing entries */
export interface Day {
  /** Date in YYYY-MM-DD format */
  date: string;
  /** List of activities for this day */
  entries: Entry[];
}

/** Owner information */
export interface Owner {
  /** User ID */
  userId: string;
  /** Display name */
  displayName: string;
}

/** Homework notebook */
export interface Notebook {
  /** Unique identifier */
  _id: string;
  /** Title of the notebook */
  title: string;
  /** Optional name (explorer alias) */
  name?: string;
  /** Optional description */
  description?: string;
  /** Thumbnail URL */
  thumbnail?: string;
  /** Owner information */
  owner: Owner;
  /** Soft delete flag (0 = active, 1 = trashed) */
  trashed?: number;
  /** Days with their entries (loaded in memory, not persisted directly) */
  data?: Day[];
  /** Active repeat patterns */
  repeats?: Repeat[];
  /** Sharing configuration */
  shared?: Array<Record<string, unknown>>;
  /** Creation date (epoch millis) */
  created?: { $date: number };
  /** Last modification date (epoch millis) */
  modified?: { $date: number };
  /** Last entries modification date (epoch millis) */
  entriesModified?: { $date: number };
}

/** Entry completion status for a user */
export interface EntryStatus {
  /** Entry ID */
  entryId: string;
  /** Homework notebook ID */
  homeworkId: string;
  /** User ID */
  userId: string;
  /** Completion flag */
  finished: boolean;
  modified?: { $date: number } | null;
  userName?: string | null;
}

/** View mode for the notebook */
export type ViewMode = 'week' | 'day';

/** Recurrence modification scope */
export type RecurrenceScope = 'ONE' | 'FUTURE' | 'ALL';

/** Weekday name used for display and styling */
export type WeekdayName =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday';
