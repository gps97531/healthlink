import { api } from './api';
import { Rule, RuleProgress, ApiResponse } from '../types';

export const rulesService = {
  // Get all rules
  getAll: async (): Promise<ApiResponse<Rule[]>> => {
    return api.get<Rule[]>('/rules');
  },

  // Get active rules only
  getActive: async (): Promise<ApiResponse<Rule[]>> => {
    return api.get<Rule[]>('/rules?active=true');
  },

  // Create a new rule
  create: async (rule: Omit<Rule, 'id' | 'createdAt'>): Promise<ApiResponse<Rule>> => {
    return api.post<Rule>('/rules', rule);
  },

  // Update a rule
  update: async (id: string, rule: Partial<Rule>): Promise<ApiResponse<Rule>> => {
    return api.put<Rule>(`/rules/${id}`, rule);
  },

  // Delete a rule
  delete: async (id: string): Promise<ApiResponse<void>> => {
    return api.delete<void>(`/rules/${id}`);
  },

  // Toggle rule active state
  toggle: async (id: string): Promise<ApiResponse<Rule>> => {
    return api.post<Rule>(`/rules/${id}/toggle`, {});
  },

  // Get today's progress for all rules
  getTodayProgress: async (): Promise<ApiResponse<RuleProgress[]>> => {
    return api.get<RuleProgress[]>('/rules/progress/today');
  },

  // Calculate earned minutes based on health data
  calculateEarnedMinutes: async (): Promise<ApiResponse<{ earnedMinutes: number; breakdown: RuleProgress[] }>> => {
    return api.get<{ earnedMinutes: number; breakdown: RuleProgress[] }>('/rules/earned');
  },
};

export default rulesService;
