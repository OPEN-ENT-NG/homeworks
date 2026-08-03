import { odeServices } from '@edifice.io/client';
import { HomeworksClient } from '@edifice.io/homeworks-client-rest';
import type {
  CreateHomeworkDto,
  CreateRepeatDto,
  DeleteRepeatDto,
  EntryRefDto,
  RecurrenceEntriesDto,
  UpdateEntryStatusDto,
  UpdateHomeworkDto,
  UpdateHomeworkEntriesDto,
} from '@edifice.io/homeworks-client-rest';

const client = new HomeworksClient({
  httpService: odeServices.http(),
});

/** Service encapsulating all Homeworks API calls via the generated REST client */
export const homeworksService = {
  /** List all notebooks for the current user */
  listHomeworks: () => client.listHomeworks(),

  /** Get a single notebook by ID with all entries and repeats */
  getHomework: (id: string) => client.getHomework(id),

  /** Create a new notebook */
  createHomework: (data: CreateHomeworkDto) => client.createHomework(data),

  /** Update a notebook */
  updateHomework: (id: string, data: UpdateHomeworkDto) =>
    client.updateHomework(id, data),

  /** Update a notebook entries */
  updateHomeworkEntries: (id: string, data: UpdateHomeworkEntriesDto) =>
    client.updateHomeworkEntries(id, data),

  /** Delete a notebook permanently */
  deleteHomework: (id: string) => client.deleteHomework(id),

  /** Move a notebook to trash */
  trashHomework: (id: string) => client.trashHomework(id),

  /** Recover a notebook from trash */
  recoverHomework: (id: string) => client.recoverHomework(id),

  /** Create or update a single entry */
  modifyEntry: (homeworkId: string, data: EntryRefDto) =>
    client.modifyEntry(homeworkId, data),

  /** Delete a single entry */
  deleteEntry: (homeworkId: string, data: EntryRefDto) =>
    client.deleteEntry(homeworkId, data),

  /** Get entry completion statuses for the current user */
  getEntryStatus: (homeworkId: string) => client.getEntryStatus(homeworkId),

  /** Update entry completion status */
  updateEntryStatus: (homeworkId: string, data: UpdateEntryStatusDto) =>
    client.updateEntryStatus(homeworkId, data),

  /** Create or update a repeat pattern with associated entries */
  createRepeat: (homeworkId: string, data: CreateRepeatDto) =>
    client.createRepeat(homeworkId, data),

  /** Delete a repeat pattern and its entries */
  deleteRepeat: (homeworkId: string, data: DeleteRepeatDto) =>
    client.deleteRepeat(homeworkId, data),

  /** Modify recurrence entries in batch */
  modifyRecurrenceEntries: (homeworkId: string, data: RecurrenceEntriesDto) =>
    client.modifyRecurrenceEntries(homeworkId, data),

  /** Delete recurrence entries in batch */
  deleteRecurrenceEntries: (homeworkId: string, data: RecurrenceEntriesDto) =>
    client.deleteRecurrenceEntries(homeworkId, data),
};
