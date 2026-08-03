import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToast } from '@edifice.io/react';
import type {
  CreateRepeatDto,
  DeleteRepeatDto,
  EntryRefDto,
  RecurrenceEntriesDto,
  UpdateEntryStatusDto,
  UpdateHomeworkEntriesDto,
} from '@edifice.io/homeworks-client-rest';

import { homeworksService } from '~/services/api/homeworks.service';

/** Query key factory for homeworks */
export const homeworkKeys = {
  all: ['homeworks'] as const,
  detail: (id: string) => [...homeworkKeys.all, id] as const,
  entryStatus: (id: string) => [...homeworkKeys.all, id, 'status'] as const,
};

/** Fetch a single homework notebook with all entries */
export const useHomework = (id: string) =>
  useQuery({
    queryKey: homeworkKeys.detail(id),
    queryFn: () => homeworksService.getHomework(id),
    enabled: !!id,
  });

/** Fetch entry completion statuses for the current user */
export const useEntryStatuses = (homeworkId: string) =>
  useQuery({
    queryKey: homeworkKeys.entryStatus(homeworkId),
    queryFn: () => homeworksService.getEntryStatus(homeworkId),
    enabled: !!homeworkId,
  });

/** Modify a single entry (create or update) */
export const useModifyEntry = (homeworkId: string) => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation('homeworks');
  return useMutation({
    mutationFn: (data: EntryRefDto) =>
      homeworksService.modifyEntry(homeworkId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: homeworkKeys.detail(homeworkId),
      });
      toast.success(t('homeworks.save.modification.confirm'));
    },
    onError: () => {
      toast.error(t('homeworks.error'));
    },
  });
};

/** Delete a single entry */
export const useDeleteEntry = (homeworkId: string) => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation('homeworks');
  return useMutation({
    mutationFn: (data: EntryRefDto) =>
      homeworksService.deleteEntry(homeworkId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: homeworkKeys.detail(homeworkId),
      });
      toast.success(t('homeworks.save.modification.remove'));
    },
    onError: () => {
      toast.error(t('homeworks.error'));
    },
  });
};

/** Update entry completion status (student/parent only) */
export const useUpdateEntryStatus = (homeworkId: string) => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation('homeworks');
  return useMutation({
    mutationFn: (data: UpdateEntryStatusDto) =>
      homeworksService.updateEntryStatus(homeworkId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: homeworkKeys.entryStatus(homeworkId),
      });
      toast.success(t('homeworks.status.saved'));
    },
    onError: () => {
      toast.error(t('homeworks.error'));
    },
  });
};

/** Create or update a repeat pattern with associated entries */
export const useCreateRepeat = (homeworkId: string) => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation('homeworks');
  return useMutation({
    mutationFn: (data: CreateRepeatDto) =>
      homeworksService.createRepeat(homeworkId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: homeworkKeys.detail(homeworkId),
      });
      toast.success(t('homeworks.save.modification.confirm'));
    },
    onError: () => {
      toast.error(t('homeworks.error'));
    },
  });
};

/** Delete a repeat pattern and its entries */
export const useDeleteRepeat = (homeworkId: string) => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation('homeworks');
  return useMutation({
    mutationFn: (data: DeleteRepeatDto) =>
      homeworksService.deleteRepeat(homeworkId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: homeworkKeys.detail(homeworkId),
      });
      toast.success(t('homeworks.save.modification.remove'));
    },
    onError: () => {
      toast.error(t('homeworks.error'));
    },
  });
};

/** Modify recurrence entries in batch */
export const useModifyRecurrenceEntries = (homeworkId: string) => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation('homeworks');
  return useMutation({
    mutationFn: (data: RecurrenceEntriesDto) =>
      homeworksService.modifyRecurrenceEntries(homeworkId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: homeworkKeys.detail(homeworkId),
      });
      toast.success(t('homeworks.save.modification.confirm'));
    },
    onError: () => {
      toast.error(t('homeworks.error'));
    },
  });
};

/** Delete recurrence entries in batch */
export const useDeleteRecurrenceEntries = (homeworkId: string) => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation('homeworks');
  return useMutation({
    mutationFn: (data: RecurrenceEntriesDto) =>
      homeworksService.deleteRecurrenceEntries(homeworkId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: homeworkKeys.detail(homeworkId),
      });
      toast.success(t('homeworks.save.modification.remove'));
    },
    onError: () => {
      toast.error(t('homeworks.error'));
    },
  });
};

/** Reorder entries within a day by updating the full notebook data */
export const useReorderEntries = (homeworkId: string) => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation('homeworks');
  return useMutation({
    mutationFn: (data: UpdateHomeworkEntriesDto) =>
      homeworksService.updateHomeworkEntries(homeworkId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: homeworkKeys.detail(homeworkId),
      });
    },
    onError: () => {
      toast.error(t('homeworks.error'));
    },
  });
};
