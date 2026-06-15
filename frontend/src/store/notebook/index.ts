import { createStore, useStore } from 'zustand';
import type { ViewMode, WeekdayName } from '~/models';
import { getMonday } from '~/utils/dates';

/** UI state for the notebook view */
interface State {
  /** Current view mode (week or day) */
  viewMode: ViewMode;
  /** Start date of the current week (always a Monday) */
  weekStart: Date;
  /** Currently selected day (for day view) */
  selectedDay: WeekdayName | null;
}

type Action = {
  actions: {
    setViewMode: (mode: ViewMode) => void;
    setWeekStart: (date: Date) => void;
    setSelectedDay: (day: WeekdayName | null) => void;
    goToPreviousWeek: () => void;
    goToNextWeek: () => void;
  };
};

type ExtractState<S> = S extends {
  getState: () => infer T;
}
  ? T
  : never;

type Params<U> = Parameters<typeof useStore<typeof store, U>>;

const initialState: State = {
  viewMode: 'week',
  weekStart: getMonday(new Date()),
  selectedDay: null,
};

// Global singleton — intentional for this app (single notebook view at a time).
// If multi-notebook support is needed, scope this store per instance via createStore + React context.
const store = createStore<State & Action>()((set) => ({
  ...initialState,
  actions: {
    setViewMode: (viewMode: ViewMode) => set(() => ({ viewMode })),
    setWeekStart: (weekStart: Date) => set(() => ({ weekStart })),
    setSelectedDay: (selectedDay: WeekdayName | null) =>
      set(() => ({ selectedDay })),
    goToPreviousWeek: () =>
      set((state) => {
        const prev = new Date(state.weekStart);
        prev.setDate(prev.getDate() - 7);
        return { weekStart: prev };
      }),
    goToNextWeek: () =>
      set((state) => {
        const next = new Date(state.weekStart);
        next.setDate(next.getDate() + 7);
        return { weekStart: next };
      }),
  },
}));

// Selectors
const viewModeSelector = (state: ExtractState<typeof store>) => state.viewMode;
const weekStartSelector = (state: ExtractState<typeof store>) =>
  state.weekStart;
const selectedDaySelector = (state: ExtractState<typeof store>) =>
  state.selectedDay;
const actionsSelector = (state: ExtractState<typeof store>) => state.actions;

// React Store
function useNotebookStore<U>(selector: Params<U>[1]) {
  return useStore(store, selector);
}

// Hooks
/** Current view mode (week or day) */
export const useViewMode = () => useNotebookStore(viewModeSelector);
/** Start date of the current week */
export const useWeekStart = () => useNotebookStore(weekStartSelector);
/** Currently selected day */
export const useSelectedDay = () => useNotebookStore(selectedDaySelector);
/** Actions to update the notebook UI state */
export const useNotebookActions = () => useNotebookStore(actionsSelector);
