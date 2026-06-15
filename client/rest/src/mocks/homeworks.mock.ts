import { HomeworkResponseDto, EntryStatusDto, DayOfWeek } from "../dtos";

/** Generates a random UUID */
export const randomUuid = (): string =>
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });

/** Creates a mock homework notebook */
export function createMockHomework(id: number): HomeworkResponseDto {
  const hw = new HomeworkResponseDto();
  hw._id = randomUuid();
  hw.title = `Cahier d'activités ${id}`;
  hw.name = hw.title;
  hw.description = `Description du cahier ${id}`;
  hw.thumbnail = "";
  hw.owner = {
    userId: randomUuid(),
    displayName: `Enseignant ${id}`,
  };
  hw.trashed = 0;
  hw.data = [
    {
      date: "2026-03-12",
      entries: [
        {
          _id: randomUuid(),
          title: `Exercice ${id}`,
          value: `<p>Faire les exercices page ${id * 10}</p>`,
        },
      ],
    },
  ];
  hw.repeats = [
    {
      id: randomUuid(),
      endDate: "2026-06-30",
      pattern: {
        paceSize: 1,
        days: [DayOfWeek.M, DayOfWeek.Th],
      },
    },
  ];
  hw.shared = [];
  return hw;
}

/** Creates a mock list of homeworks */
export function createMockHomeworkList(
  count: number = 5,
): HomeworkResponseDto[] {
  return Array.from({ length: count }, (_, i) => createMockHomework(i + 1));
}

/** Creates a mock entry status */
export function createMockEntryStatus(
  homeworkId: string,
  entryId: string,
  finished: boolean = false,
): EntryStatusDto {
  const status = new EntryStatusDto();
  status.homeworkId = homeworkId;
  status.entryId = entryId;
  status.userId = randomUuid();
  status.finished = finished;
  return status;
}

/** Pre-built mock data */
export const mockHomeworkList: HomeworkResponseDto[] = createMockHomeworkList();
export const mockEmptyHomeworkList: HomeworkResponseDto[] = [];
export const mockSingleHomework: HomeworkResponseDto = createMockHomework(1);
