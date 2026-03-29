import { api } from './api';
import { SocialSession, DailySocialUsage, SocialPlatform, ApiResponse } from '../types';
import { getTodayString, generateId } from '../utils';

export const socialService = {
  // Start a new session
  startSession: async (platform: SocialPlatform): Promise<ApiResponse<SocialSession>> => {
    return api.post<SocialSession>('/social/sessions/start', {
      platform,
      date: getTodayString(),
    });
  },

  // End an active session
  endSession: async (sessionId: string): Promise<ApiResponse<SocialSession>> => {
    return api.post<SocialSession>(`/social/sessions/${sessionId}/end`, {});
  },

  // Log a manual session
  logSession: async (
    platform: SocialPlatform,
    duration: number,
    date?: string
  ): Promise<ApiResponse<SocialSession>> => {
    return api.post<SocialSession>('/social/sessions', {
      platform,
      duration,
      date: date || getTodayString(),
    });
  },

  // Get today's usage
  getTodayUsage: async (): Promise<ApiResponse<DailySocialUsage>> => {
    return api.get<DailySocialUsage>(`/social/usage/${getTodayString()}`);
  },

  // Get usage for specific date
  getUsageByDate: async (date: string): Promise<ApiResponse<DailySocialUsage>> => {
    return api.get<DailySocialUsage>(`/social/usage/${date}`);
  },

  // Get weekly usage
  getWeeklyUsage: async (): Promise<ApiResponse<DailySocialUsage[]>> => {
    return api.get<DailySocialUsage[]>('/social/usage/weekly');
  },

  // Get active session
  getActiveSession: async (): Promise<ApiResponse<SocialSession | null>> => {
    return api.get<SocialSession | null>('/social/sessions/active');
  },
};

export default socialService;
