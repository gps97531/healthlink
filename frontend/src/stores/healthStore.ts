import { create } from 'zustand';
import { HealthData, HealthGoal } from '../types';
import { healthService } from '../services/healthService';
import { getTodayString, generateId } from '../utils';

interface HealthState {
  todayData: HealthData | null;
  weeklyData: HealthData[];
  goals: HealthGoal;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  fetchTodayData: () => Promise<void>;
  fetchWeeklyData: () => Promise<void>;
  updateSteps: (steps: number) => Promise<void>;
  updateSleep: (hours: number) => Promise<void>;
  updateHeartRate: (rate: number) => Promise<void>;
  setGoals: (goals: Partial<HealthGoal>) => void;
  clearError: () => void;
}

const defaultGoals: HealthGoal = {
  steps: 10000,
  sleepHours: 8,
  heartRate: { min: 60, max: 100 },
};

const createDefaultTodayData = (): HealthData => ({
  id: generateId(),
  date: getTodayString(),
  steps: 0,
  sleepHours: 0,
  heartRate: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

export const useHealthStore = create<HealthState>((set, get) => ({
  todayData: null,
  weeklyData: [],
  goals: defaultGoals,
  isLoading: false,
  error: null,

  fetchTodayData: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await healthService.getByDate(getTodayString());
      if (response.success && response.data) {
        set({ todayData: response.data });
      } else {
        // Create default data if none exists
        set({ todayData: createDefaultTodayData() });
      }
    } catch (error: any) {
      set({ error: error.message, todayData: createDefaultTodayData() });
    } finally {
      set({ isLoading: false });
    }
  },

  fetchWeeklyData: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await healthService.getWeeklySummary();
      if (response.success && response.data) {
        set({ weeklyData: response.data });
      }
    } catch (error: any) {
      set({ error: error.message });
    } finally {
      set({ isLoading: false });
    }
  },

  updateSteps: async (steps: number) => {
    const current = get().todayData || createDefaultTodayData();
    const updated = { ...current, steps, updatedAt: new Date().toISOString() };
    set({ todayData: updated });
    
    try {
      await healthService.updateSteps(steps);
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  updateSleep: async (hours: number) => {
    const current = get().todayData || createDefaultTodayData();
    const updated = { ...current, sleepHours: hours, updatedAt: new Date().toISOString() };
    set({ todayData: updated });
    
    try {
      await healthService.updateSleep(hours);
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  updateHeartRate: async (rate: number) => {
    const current = get().todayData || createDefaultTodayData();
    const updated = { ...current, heartRate: rate, updatedAt: new Date().toISOString() };
    set({ todayData: updated });
    
    try {
      await healthService.updateHeartRate(rate);
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  setGoals: (goals: Partial<HealthGoal>) => {
    set((state) => ({ goals: { ...state.goals, ...goals } }));
  },

  clearError: () => set({ error: null }),
}));
