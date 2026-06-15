import { ResourceService } from '@edifice.io/client';
import type { AppParams } from 'ode-explorer/lib';
import { WORKFLOW_RIGHTS } from './constants';

/** Explorer configuration for homeworks */
export const explorerConfig = {
  app: 'homeworks',
  service: ResourceService,
  types: ['homeworks'],
  filters: [
    { id: 'owner', defaultValue: true },
    { id: 'public', defaultValue: false },
    { id: 'shared', defaultValue: true },
  ],
  orders: [
    { id: 'name', defaultValue: 'asc', i18n: 'explorer.sorts.name' },
    { id: 'updatedAt', i18n: 'explorer.sorts.updatedat' },
  ],
  actions: [
    {
      id: 'open',
      workflow: WORKFLOW_RIGHTS.HOMEWORKS_ACCESS,
      target: 'actionbar',
      right: 'read',
    },
    {
      id: 'share',
      workflow: WORKFLOW_RIGHTS.HOMEWORKS_ACCESS,
      target: 'actionbar',
      right: 'manager',
    },
    {
      id: 'edit',
      workflow: WORKFLOW_RIGHTS.HOMEWORKS_ACCESS,
      target: 'actionbar',
      right: 'manager',
    },
    {
      id: 'create',
      workflow: WORKFLOW_RIGHTS.HOMEWORKS_CREATE,
      target: 'tree',
    },
    {
      id: 'copy',
      workflow: WORKFLOW_RIGHTS.HOMEWORKS_CREATE,
      target: 'actionbar',
      right: 'read',
    },
    {
      id: 'move',
      workflow: WORKFLOW_RIGHTS.HOMEWORKS_ACCESS,
      target: 'actionbar',
      right: 'read',
    },
    {
      id: 'delete',
      workflow: WORKFLOW_RIGHTS.HOMEWORKS_ACCESS,
      target: 'actionbar',
      right: 'read',
    },
  ],
  trashActions: [
    {
      id: 'restore',
      available: true,
      target: 'actionbar',
      workflow: '',
      right: 'manager',
    },
    {
      id: 'delete',
      available: true,
      target: 'actionbar',
      workflow: '',
      right: 'manager',
    },
  ],
} satisfies AppParams;
