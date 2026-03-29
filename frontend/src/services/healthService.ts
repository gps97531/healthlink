import { api } from './api';
import { HealthData, ApiResponse } from '../types';
import { getTodayString, generateId } from '../utils';

export const healthService = {
  // Get health data for a specific date
  getByDate: async (date: string): Promise<ApiResponse<HealthData>> => {
    return api.get<HealthData>(`/health/${date}`);
  },

  // Get health data for date range
  getRange: async (startDate: string, endDate: string): Promise<ApiResponse<HealthData[]>> => {
    return api.get<HealthData[]>(`/health?start=${startDate}&end=${endDate}`);
  },

  // Create or update health data for today
  saveToday: async (data: Partial<HealthData>): Promise<ApiResponse<HealthData>> => {
    const today = getTodayString();
    return api.post<HealthData>('/health', {
      ...data,
      date: today,
    });
  },

  // Update specific health metrics
  updateSteps: async (steps: number): Promise<ApiResponse<HealthData>> => {
    return api.post<HealthData>('/health/steps', { steps, date: getTodayString() });
  },

  updateSleep: async (hours: number): Promise<ApiResponse<HealthData>> => {
    return api.post<HealthData>('/health/sleep', { sleepHours: hours, date: getTodayString() });
  },

  updateHeartRate: async (heartRate: number): Promise<ApiResponse<HealthData>> => {
    return api.post<HealthData>('/health/heartrate', { heartRate, date: getTodayString() });
  },

  // Get weekly summary
  getWeeklySummary: async (): Promise<ApiResponse<HealthData[]>> => {
    return api.get<HealthData[]>('/health/weekly');
  },
};

export default healthService;
