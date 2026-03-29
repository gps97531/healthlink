import { create } from 'zustand';
import { SocialSession, DailySocialUsage, SocialPlatform } from '../types';
import { socialService } from '../services/socialService';
import { getTodayString, generateId, calculateDuration } from '../utils';

interface SocialState {
  todayUsage: DailySocialUsage | null;
  weeklyUsage: DailySocialUsage[];
  activeSession: SocialSession | null;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  fetchTodayUsage: () => Promise<void>;
  fetchWeeklyUsage: () => Promise<void>;
  startSession: (platform: SocialPlatform) => Promise<void>;
  endSession: () => Promise<void>;
  logManualSession: (platform: SocialPlatform, duration: number) => Promise<void>;
  clearError: () => void;
}

const createDefaultUsage = (): DailySocialUsage => ({
  date: getTodayString(),
  totalMinutes: 0,
  sessions: [],
  byPlatform: {
    instagram: 0,
    twitter: 0,
    tiktok: 0,
    facebook: 0,
    youtube: 0,
    other: 0,
  },
});

export const useSocialStore = create<SocialState>((set, get) => ({
  todayUsage: null,
  weeklyUsage: [],
  activeSession: null,
  isLoading: false,
  error: null,

  fetchTodayUsage: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await socialService.getTodayUsage();
      if (response.success && response.data) {
        set({ todayUsage: response.data });
      } else {
        set({ todayUsage: createDefaultUsage() });
      }
    } catch (error: any) {
      set({ error: error.message, todayUsage: createDefaultUsage() });
    } finally {
      set({ isLoading: false });
    }
  },

  fetchWeeklyUsage: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await socialService.getWeeklyUsage();
      if (response.success && response.data) {
        set({ weeklyUsage: response.data });
      }
    } catch (error: any) {
      set({ error: error.message });
    } finally {
      set({ isLoading: false });
    }
  },

  startSession: async (platform: SocialPlatform) => {
    const session: SocialSession = {
      id: generateId(),
      platform,
      startTime: new Date().toISOString(),
      duration: 0,
      date: getTodayString(),
    };
    set({ activeSession: session });

    try {
      const response = await socialService.startSession(platform);
      if (response.success && response.data) {
        set({ activeSession: response.data });
      }
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  endSession: async () => {
    const { activeSession, todayUsage } = get();
    if (!activeSession) return;

    const endTime = new Date().toISOString();
    const duration = calculateDuration(activeSession.startTime, endTime);
    
    const completedSession: SocialSession = {
      ...activeSession,
      endTime,
      duration,
    };

    // Update local state immediately
    const currentUsage = todayUsage || createDefaultUsage();
    const updatedUsage: DailySocialUsage = {
      ...currentUsage,
      totalMinutes: currentUsage.totalMinutes + duration,
      sessions: [...currentUsage.sessions, completedSession],
      byPlatform: {
        ...currentUsage.byPlatform,
        [activeSession.platform]: currentUsage.byPlatform[activeSession.platform] + duration,
      },
    };

    set({ activeSession: null, todayUsage: updatedUsage });

    try {
      await socialService.endSession(activeSession.id);
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  logManualSession: async (platform: SocialPlatform, duration: number) => {
    const { todayUsage } = get();
    const currentUsage = todayUsage || createDefaultUsage();
    
    const session: SocialSession = {
      id: generateId(),
      platform,
      startTime: new Date().toISOString(),
      endTime: new Date().toISOString(),
      duration,
      date: getTodayString(),
    };

    const updatedUsage: DailySocialUsage = {
      ...currentUsage,
      totalMinutes: currentUsage.totalMinutes + duration,
      sessions: [...currentUsage.sessions, session],
      byPlatform: {
        ...currentUsage.byPlatform,
        [platform]: currentUsage.byPlatform[platform] + duration,
      },
    };

    set({ todayUsage: updatedUsage });

    try {
      await socialService.logSession(platform, duration);
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  clearError: () => set({ error: null }),
}));
