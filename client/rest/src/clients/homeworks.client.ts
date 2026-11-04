import "reflect-metadata";
import {
  BaseApiClient,
  type ApiClientOptions,
  type RequestOptions,
} from "@edifice.io/rest-client-base";
import {
  HomeworkResponseDto,
  CreateHomeworkDto,
  UpdateHomeworkDto,
  EntryRefDto,
  RecurrenceEntriesDto,
  CreateRepeatDto,
  DeleteRepeatDto,
  UpdateEntryStatusDto,
  EntryStatusDto,
  ShareRightDto,
  UpdateHomeworkEntriesDto,
} from "../dtos";

/**
 * Client for interacting with the Homeworks API.
 * Provides methods for managing homework notebooks, entries, repeats, and entry statuses.
 *
 * @example
 * // With Edifice HttpService
 * import { odeServices } from '@edifice.io/client';
 * const client = new HomeworksClient({ httpService: odeServices.http() });
 *
 * @example
 * // Fetch a notebook and its sharing rights
 * const notebook = await client.getHomework('db99f5e0-ae33-4b3b-b632-448e233c1e6a');
 * const rights = await client.getSharedRights('db99f5e0-ae33-4b3b-b632-448e233c1e6a');
 */
export class HomeworksClient extends BaseApiClient {
  constructor(options: ApiClientOptions = {}) {
    super(options);
  }

  /**
   * List all homework notebooks for the current user.
   * @param options - Additional request options
   * @returns Array of homework notebooks
   */
  async listHomeworks(
    options?: RequestOptions,
  ): Promise<HomeworkResponseDto[]> {
    return this.get<HomeworkResponseDto[]>(
      "/homeworks/list",
      undefined,
      options,
    );
  }

  /**
   * Get a single homework notebook by ID, including all entries and repeat patterns.
   * @param id - Unique identifier of the homework notebook
   * @param options - Additional request options
   * @returns The full homework notebook with entries and repeats
   */
  async getHomework(
    id: string,
    options?: RequestOptions,
  ): Promise<HomeworkResponseDto> {
    return this.get<HomeworkResponseDto>(
      `/homeworks/get/${id}`,
      undefined,
      options,
    );
  }

  /**
   * Create a new homework notebook.
   * @param data - Notebook creation payload (title required)
   * @param options - Additional request options
   * @returns The created notebook
   */
  async createHomework(
    data: CreateHomeworkDto,
    options?: RequestOptions,
  ): Promise<HomeworkResponseDto> {
    return this.post<HomeworkResponseDto>(
      "/homeworks",
      data,
      undefined,
      options,
    );
  }

  /**
   * Update a homework notebook's metadata or content.
   * @param id - Unique identifier of the notebook to update
   * @param data - Fields to update (all optional)
   * @param options - Additional request options
   * @returns The updated notebook
   */
  async updateHomework(
    id: string,
    data: UpdateHomeworkDto,
    options?: RequestOptions,
  ): Promise<HomeworkResponseDto> {
    return this.put<HomeworkResponseDto>(
      `/homeworks/${id}`,
      data,
      undefined,
      options,
    );
  }

  /**
   * Update a homework notebook's entries.
   * @param id - Unique identifier of the notebook to update
   * @param data - Entries
   * @param options - Additional request options
   * @returns The updated notebook
   */
  async updateHomeworkEntries(
    id: string,
    data: UpdateHomeworkEntriesDto,
    options?: RequestOptions,
  ): Promise<HomeworkResponseDto> {
    return this.put<HomeworkResponseDto>(
      `/homeworks/${id}/entries`,
      data,
      undefined,
      options,
    );
  }

  /**
   * Permanently delete a homework notebook.
   * @param id - Unique identifier of the notebook to delete
   * @param options - Additional request options
   */
  async deleteHomework(id: string, options?: RequestOptions): Promise<void> {
    return this.delete(`/homeworks/${id}`, undefined, options);
  }

  /**
   * Move a notebook to the trash.
   * @param id - Unique identifier of the notebook to trash
   * @param options - Additional request options
   * @returns The updated notebook (trashed state)
   */
  async trashHomework(
    id: string,
    options?: RequestOptions,
  ): Promise<HomeworkResponseDto> {
    return this.put<HomeworkResponseDto>(
      `/homeworks/${id}/trash`,
      {},
      undefined,
      options,
    );
  }

  /**
   * Recover a notebook from the trash.
   * @param id - Unique identifier of the notebook to recover
   * @param options - Additional request options
   * @returns The updated notebook (restored state)
   */
  async recoverHomework(
    id: string,
    options?: RequestOptions,
  ): Promise<HomeworkResponseDto> {
    return this.put<HomeworkResponseDto>(
      `/homeworks/${id}/recover`,
      {},
      undefined,
      options,
    );
  }

  /**
   * Create or update a single entry within a notebook.
   * @param homeworkId - Unique identifier of the notebook
   * @param data - Entry reference payload (date, entryid, title, value)
   * @param options - Additional request options
   * @returns Operation status
   */
  async modifyEntry(
    homeworkId: string,
    data: EntryRefDto,
    options?: RequestOptions,
  ): Promise<{ status: string }> {
    return this.put<{ status: string }>(
      `/homeworks/${homeworkId}/entry`,
      data,
      undefined,
      options,
    );
  }

  /**
   * Delete a single entry from a notebook.
   * @param homeworkId - Unique identifier of the notebook
   * @param data - Entry reference payload identifying the entry to delete
   * @param options - Additional request options
   * @returns Operation status
   */
  async deleteEntry(
    homeworkId: string,
    data: EntryRefDto,
    options?: RequestOptions,
  ): Promise<{ status: string }> {
    return this.put<{ status: string }>(
      `/homeworks/${homeworkId}/entry/delete`,
      data,
      undefined,
      options,
    );
  }

  /**
   * Get entry completion statuses for the current user.
   * @param homeworkId - Unique identifier of the notebook
   * @param options - Additional request options
   * @returns Array of entry statuses (finished/unfinished) for the current user
   */
  async getEntryStatus(
    homeworkId: string,
    options?: RequestOptions,
  ): Promise<EntryStatusDto[]> {
    return this.get<EntryStatusDto[]>(
      `/homeworks/${homeworkId}/entry/status`,
      undefined,
      options,
    );
  }

  /**
   * Update the completion status of an entry (student/parent only).
   * @param homeworkId - Unique identifier of the notebook
   * @param data - Entry ID and new finished state
   * @param options - Additional request options
   */
  async updateEntryStatus(
    homeworkId: string,
    data: UpdateEntryStatusDto,
    options?: RequestOptions,
  ): Promise<Pick<EntryStatusDto, "modified" | "userName">> {
    return this.put<Pick<EntryStatusDto, "modified" | "userName">>(
      `/homeworks/${homeworkId}/entry/status`,
      data,
      undefined,
      options,
    );
  }

  /**
   * Create or update a repeat pattern along with its associated entries.
   * @param homeworkId - Unique identifier of the notebook
   * @param data - Repeat payload (pattern, entries to delete, entries to create)
   * @param options - Additional request options
   */
  async createRepeat(
    homeworkId: string,
    data: CreateRepeatDto,
    options?: RequestOptions,
  ): Promise<void> {
    return this.put<void>(
      `/homeworks/${homeworkId}/entries/repeat`,
      data,
      undefined,
      options,
    );
  }

  /**
   * Delete a repeat pattern and all its associated entries.
   * @param homeworkId - Unique identifier of the notebook
   * @param data - Repeat deletion payload (repeatid, entryid, entries to delete)
   * @param options - Additional request options
   */
  async deleteRepeat(
    homeworkId: string,
    data: DeleteRepeatDto,
    options?: RequestOptions,
  ): Promise<void> {
    return this.put<void>(
      `/homeworks/${homeworkId}/entries/repeat/delete`,
      data,
      undefined,
      options,
    );
  }

  /**
   * Modify a batch of recurrence entries (e.g. update this and all following occurrences).
   * @param homeworkId - Unique identifier of the notebook
   * @param data - Batch of recurrence entry references to modify
   * @param options - Additional request options
   * @returns The updated notebook
   */
  async modifyRecurrenceEntries(
    homeworkId: string,
    data: RecurrenceEntriesDto,
    options?: RequestOptions,
  ): Promise<HomeworkResponseDto> {
    return this.put<HomeworkResponseDto>(
      `/homeworks/${homeworkId}/entries/recurrence`,
      data,
      undefined,
      options,
    );
  }

  /**
   * Delete a batch of recurrence entries (e.g. delete this and all following occurrences).
   * @param homeworkId - Unique identifier of the notebook
   * @param data - Batch of recurrence entry references to delete
   * @param options - Additional request options
   * @returns The updated notebook
   */
  async deleteRecurrenceEntries(
    homeworkId: string,
    data: RecurrenceEntriesDto,
    options?: RequestOptions,
  ): Promise<HomeworkResponseDto> {
    return this.put<HomeworkResponseDto>(
      `/homeworks/${homeworkId}/entries/recurrence/delete`,
      data,
      undefined,
      options,
    );
  }

  /**
   * Retrieve the sharing rights for a given homework notebook.
   * @param id - Unique identifier of the homework resource
   * @param options - Additional request options
   * @returns The list of sharing entries (users/groups with their access rights)
   */
  async getSharedRights(
    id: string,
    options?: RequestOptions,
  ): Promise<ShareRightDto[]> {
    return this.get<ShareRightDto[]>(`/homeworks/share/json/${id}`, undefined, options);
  }
}
