import { ApiProperty, ApiPropertyOptional } from "@edifice.io/rest-client-base";
import {
  IsOptional,
  IsString,
  IsBoolean,
  IsInt,
  IsArray,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

/** MongoDB date format returned by the backend */
export class MongoDateDto {
  @ApiProperty({ description: "Unix timestamp in milliseconds", example: 1716364800000 })
  @IsInt()
  $date: number;
}

/** Java FQDN action names granted as boolean rights in a sharing entry */
export type HomeworksAction =
  // Read rights
  | "fr-wseduc-homeworks-controllers-HomeworksController|getHomework"
  | "fr-wseduc-homeworks-controllers-HomeworksController|getEntryStatus"
  | "fr-wseduc-homeworks-controllers-HomeworksController|updateEntryStatus"
  | "fr-wseduc-homeworks-controllers-HomeworksController|listRights"
  // Contributor rights
  | "fr-wseduc-homeworks-controllers-HomeworksController|modifyEntry"
  | "fr-wseduc-homeworks-controllers-HomeworksController|deleteEntry"
  | "fr-wseduc-homeworks-controllers-HomeworksController|updateHomeworks"
  | "fr-wseduc-homeworks-controllers-HomeworksController|createRepeat"
  | "fr-wseduc-homeworks-controllers-HomeworksController|deleteRepeat"
  | "fr-wseduc-homeworks-controllers-HomeworksController|modifyRecurrenceEntries"
  | "fr-wseduc-homeworks-controllers-HomeworksController|deleteRecurrenceEntries"
  // Manager rights
  | "fr-wseduc-homeworks-controllers-HomeworksController|addRights"
  | "fr-wseduc-homeworks-controllers-HomeworksController|dropRights"
  | "fr-wseduc-homeworks-controllers-HomeworksController|shareResource"
  | "fr-wseduc-homeworks-controllers-HomeworksController|deleteHomeworks"
  | "fr-wseduc-homeworks-controllers-HomeworksController|trashHomeworks"
  | "fr-wseduc-homeworks-controllers-HomeworksController|recoverHomeworks";

/**
 * A sharing entry for a homework notebook.
 * Each entry represents a user or group along with their granted action rights,
 * expressed as `HomeworksAction` keys mapped to `true`.
 */
export type ShareRightDto = {
  userId?: string;
  groupId?: string;
} & Partial<Record<HomeworksAction, boolean>>;

/** Days of the week for repeat patterns */
export enum DayOfWeek {
  M = "M",
  Tu = "Tu",
  W = "W",
  Th = "Th",
  F = "F",
  Sa = "Sa",
}

/** Repeat pattern definition */
export class RepeatPatternDto {
  @ApiProperty({ description: "Interval between occurrences in weeks", example: 1 })
  @IsInt()
  paceSize: number;

  @ApiProperty({ description: "Days of the week on which the repeat occurs", example: ["M", "W", "F"] })
  @IsArray()
  days: DayOfWeek[];
}

/** A repeat schedule for entries */
export class RepeatDto {
  @ApiProperty({ description: "Unique repeat pattern ID", example: "64a1f3e2-0000-0000-0000-000000000099" })
  @IsString()
  id: string;

  @ApiProperty({ description: "End date of the repeat schedule (YYYY-MM-DD)", example: "2024-12-20" })
  @IsString()
  endDate: string;

  @ApiProperty({ description: "Recurrence pattern (days and interval)" })
  pattern: RepeatPatternDto;
}

/** A single entry within a day */
export class EntryDto {
  @ApiProperty({ description: "Unique entry ID", example: "64a1f3e2-0000-0000-0000-000000000001" })
  @IsString()
  _id: string;

  @ApiPropertyOptional({ description: "Subject or title of the entry", example: "Mathématiques" })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ description: "HTML content of the entry", example: "<p>Exercices p.42 n°1 à 5</p>" })
  @IsString()
  value: string;

  @ApiPropertyOptional({ description: "ID of the repeat pattern this entry belongs to", example: "64a1f3e2-0000-0000-0000-000000000099" })
  @IsOptional()
  @IsString()
  repeatId?: string;
}

/** A day containing entries */
export class DayDto {
  @ApiProperty({ description: "Date (YYYY-MM-DD)", example: "2024-09-15" })
  @IsString()
  date: string;

  @ApiProperty({ description: "List of homework entries for this day", type: [EntryDto] })
  @IsArray()
  entries: EntryDto[];
}

/** Owner information */
export class OwnerDto {
  @ApiProperty({ description: "User ID of the notebook owner", example: "b9ea566a-c3d4-41ef-9806-65d6beb3bddb" })
  @IsString()
  userId: string;

  @ApiProperty({ description: "Display name of the notebook owner", example: "Jean Dupont" })
  @IsString()
  displayName: string;
}

/** Full homework notebook response */
export class HomeworkResponseDto {
  @ApiProperty({ description: "Unique notebook ID", example: "db99f5e0-ae33-4b3b-b632-448e233c1e6a" })
  _id: string;

  @ApiProperty({ description: "Title of the notebook", example: "Carnet de CM2 — Mme Martin" })
  title: string;

  @ApiPropertyOptional({ description: "Internal name", example: "carnet-cm2" })
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ description: "Description of the notebook", example: "Devoirs et activités de la classe de CM2" })
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: "URL of the notebook thumbnail image" })
  @IsOptional()
  thumbnail?: string;

  @ApiProperty({ description: "Owner of the notebook" })
  owner: OwnerDto;

  @ApiPropertyOptional({ description: "Trash state: 1 if in trash, 0 or absent otherwise", example: 0 })
  @IsOptional()
  trashed?: number;

  @ApiPropertyOptional({ description: "Days with homework entries", type: [DayDto] })
  @IsOptional()
  data?: DayDto[];

  @ApiPropertyOptional({ description: "Active repeat patterns for this notebook", type: [RepeatDto] })
  @IsOptional()
  repeats?: RepeatDto[];

  @ApiPropertyOptional({
    description: "List of users or groups this homework is shared with, along with their granted action rights",
    example: [{ userId: "b9ea566a-c3d4-41ef-9806-65d6beb3bddb", "fr-wseduc-homeworks-controllers-HomeworksController|getHomework": true }],
  })
  @IsOptional()
  @IsArray()
  shared?: ShareRightDto[];

  @ApiPropertyOptional({ type: MongoDateDto, description: "Creation date" })
  @IsOptional()
  @ValidateNested()
  @Type(() => MongoDateDto)
  created?: MongoDateDto;

  @ApiPropertyOptional({ type: MongoDateDto, description: "Last modification date of the notebook" })
  @IsOptional()
  @ValidateNested()
  @Type(() => MongoDateDto)
  modified?: MongoDateDto;

  @ApiPropertyOptional({ type: MongoDateDto, description: "Last modification date of the entries" })
  @IsOptional()
  @ValidateNested()
  @Type(() => MongoDateDto)
  entriesModified?: MongoDateDto;
}

/** Create homework request */
export class CreateHomeworkDto {
  @ApiProperty({ description: "Title of the notebook", example: "Carnet de CM2 — Mme Martin" })
  @IsString()
  title: string;

  @ApiPropertyOptional({ description: "Description of the notebook" })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: "URL of the notebook thumbnail image" })
  @IsOptional()
  @IsString()
  thumbnail?: string;

  @ApiPropertyOptional({ description: "Initial repeat patterns", type: [RepeatDto] })
  @IsOptional()
  @IsArray()
  repeats?: RepeatDto[];

  @ApiPropertyOptional({ description: "Target folder ID", example: 42 })
  @IsOptional()
  folder?: number;
}

/** Update homework request */
export class UpdateHomeworkDto {
  @ApiPropertyOptional({ description: "New title of the notebook", example: "Carnet de CM2 — Mme Martin" })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ description: "New description" })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: "New thumbnail URL" })
  @IsOptional()
  @IsString()
  thumbnail?: string;

  @ApiPropertyOptional({ description: "Trash state: 1 to trash, 0 to restore", example: 1 })
  @IsOptional()
  @IsInt()
  trashed?: number;

  @ApiPropertyOptional({ description: "Updated entries data", type: [DayDto] })
  @IsOptional()
  @IsArray()
  data?: DayDto[];

  @ApiPropertyOptional({ description: "Updated repeat patterns", type: [RepeatDto] })
  @IsOptional()
  @IsArray()
  repeats?: RepeatDto[];
}

export class UpdateHomeworkEntriesDto {
  @ApiPropertyOptional({ description: "Updated entries data", type: [DayDto] })
  @IsArray()
  data: DayDto[];
}

/** Entry reference for single entry operations */
export class EntryRefDto {
  @ApiProperty({ description: "Target date for the entry (YYYY-MM-DD)", example: "2024-09-15" })
  @IsString()
  date: string;

  @ApiProperty({ description: "Entry ID", example: "64a1f3e2-0000-0000-0000-000000000001" })
  @IsString()
  entryid: string;

  @ApiPropertyOptional({ description: "Subject or title of the entry", example: "Mathématiques" })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ description: "HTML content of the entry", example: "<p>Exercices p.42</p>" })
  @IsOptional()
  @IsString()
  value?: string;

  @ApiPropertyOptional({ description: "ID of the repeat pattern this entry belongs to", example: "64a1f3e2-0000-0000-0000-000000000099" })
  @IsOptional()
  @IsString()
  repeatid?: string;
}

/** Recurrence entry reference (requires repeatid) */
export class RecurrenceEntryDto {
  @ApiProperty({ description: "Target date for the entry (YYYY-MM-DD)", example: "2024-09-15" })
  @IsString()
  date: string;

  @ApiProperty({ description: "Entry ID", example: "64a1f3e2-0000-0000-0000-000000000001" })
  @IsString()
  entryid: string;

  @ApiProperty({ description: "ID of the repeat pattern this entry belongs to", example: "64a1f3e2-0000-0000-0000-000000000099" })
  @IsString()
  repeatid: string;

  @ApiPropertyOptional({ description: "Subject or title of the entry", example: "Mathématiques" })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ description: "HTML content of the entry", example: "<p>Exercices p.42</p>" })
  @IsOptional()
  @IsString()
  value?: string;
}

/** Recurrence entries batch request */
export class RecurrenceEntriesDto {
  @ApiProperty()
  @IsArray()
  entries: RecurrenceEntryDto[];
}

/** Repeat creation/update request */
export class CreateRepeatDto {
  @ApiProperty()
  repeat: RepeatDto;

  @ApiProperty()
  @IsArray()
  deleteEntries: RecurrenceEntryDto[];

  @ApiProperty()
  @IsArray()
  newEntries: RecurrenceEntryDto[];
}

/** Delete repeat request */
export class DeleteRepeatDto {
  @ApiProperty()
  @IsString()
  entryid: string;

  @ApiProperty({ description: "Date (YYYY-MM-DD)" })
  @IsString()
  date: string;

  @ApiProperty()
  @IsString()
  repeatid: string;

  @ApiProperty()
  @IsArray()
  deleteEntries: RecurrenceEntryDto[];
}

/** Entry status DTO */
export class EntryStatusDto {
  @ApiProperty({ description: "Entry ID", example: "64a1f3e2-0000-0000-0000-000000000001" })
  @IsString()
  entryId: string;

  @ApiProperty({ description: "Notebook ID", example: "db99f5e0-ae33-4b3b-b632-448e233c1e6a" })
  @IsString()
  homeworkId: string;

  @ApiProperty({ description: "User ID of the student", example: "b9ea566a-c3d4-41ef-9806-65d6beb3bddb" })
  @IsString()
  userId: string;

  @ApiProperty({ description: "Whether the student has marked the entry as done", example: true })
  @IsBoolean()
  finished: boolean;

  @ApiPropertyOptional({ description: "Last status update date", type: MongoDateDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => MongoDateDto)
  modified?: MongoDateDto | null;

  @ApiPropertyOptional({ description: "Name of the user who updated this status" })
  @IsOptional()
  @IsString()
  userName?: string | null;
}

/** Update entry status request */
export class UpdateEntryStatusDto {
  @ApiProperty({ description: "Entry ID to update", example: "64a1f3e2-0000-0000-0000-000000000001" })
  @IsString()
  entryid: string;

  @ApiProperty({ description: "New completion status", example: true })
  @IsBoolean()
  finished: boolean;
}
