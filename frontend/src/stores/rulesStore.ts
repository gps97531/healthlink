import { create } from 'zustand';
import { Rule, RuleProgress, RuleType, RuleMetric, SocialPlatform } from '../types';
import { rulesService } from '../services/rulesService';
import { generateId } from '../utils';

interface RulesState {
  rules: Rule[];
  progress: RuleProgress[];
  earnedMinutes: number;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  fetchRules: () => Promise<void>;
  fetchProgress: () => Promise<void>;
  createRule: (rule: Omit<Rule, 'id' | 'createdAt'>) => Promise<void>;
  updateRule: (id: string, rule: Partial<Rule>) => Promise<void>;
  deleteRule: (id: string) => Promise<void>;
  toggleRule: (id: string) => Promise<void>;
  calculateProgress: (healthData: { steps: number; sleepHours: number; heartRate: number | null }) => void;
  clearError: () => void;
}

// Default rules to get started
const defaultRules: Rule[] = [
  {
    id: 'default-1',
    name: '10K Steps Challenge',
    type: 'unlock',
    metric: 'steps',
    threshold: 10000,
    rewardMinutes: 30,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'default-2',
    name: 'Good Night Sleep',
    type: 'unlock',
    metric: 'sleep',
    threshold: 7,
    rewardMinutes: 20,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'default-3',
    name: '5K Steps Bonus',
    type: 'reward',
    metric: 'steps',
    threshold: 5000,
    rewardMinutes: 15,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
];

export const useRulesStore = create<RulesState>((set, get) => ({
  rules: defaultRules,
  progress: [],
  earnedMinutes: 0,
  isLoading: false,
  error: null,

  fetchRules: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await rulesService.getAll();
      if (response.success && response.data && response.data.length > 0) {
        set({ rules: response.data });
      }
    } catch (error: any) {
      set({ error: error.message });
    } finally {
      set({ isLoading: false });
    }
  },

  fetchProgress: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await rulesService.getTodayProgress();
      if (response.success && response.data) {
        set({ progress: response.data });
      }
    } catch (error: any) {
      set({ error: error.message });
    } finally {
      set({ isLoading: false });
    }
  },

  createRule: async (ruleData) => {
    const newRule: Rule = {
      ...ruleData,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    
    set((state) => ({ rules: [...state.rules, newRule] }));

    try {
      await rulesService.create(ruleData);
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  updateRule: async (id: string, ruleData: Partial<Rule>) => {
    set((state) => ({
      rules: state.rules.map((r) => (r.id === id ? { ...r, ...ruleData } : r)),
    }));

    try {
      await rulesService.update(id, ruleData);
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  deleteRule: async (id: string) => {
    set((state) => ({
      rules: state.rules.filter((r) => r.id !== id),
    }));

    try {
      await rulesService.delete(id);
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  toggleRule: async (id: string) => {
    set((state) => ({
      rules: state.rules.map((r) =>
        r.id === id ? { ...r, isActive: !r.isActive } : r
      ),
    }));

    try {
      await rulesService.toggle(id);
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  calculateProgress: (healthData) => {
    const { rules } = get();
    const activeRules = rules.filter((r) => r.isActive);
    
    let totalEarned = 0;
    const progressList: RuleProgress[] = activeRules.map((rule) => {
      let currentValue = 0;
      
      switch (rule.metric) {
        case 'steps':
          currentValue = healthData.steps;
          break;
        case 'sleep':
          currentValue = healthData.sleepHours;
          break;
        case 'heartRate':
          currentValue = healthData.heartRate || 0;
          break;
      }

      const progress = Math.min((currentValue / rule.threshold) * 100, 100);
      const isCompleted = currentValue >= rule.threshold;
      const earnedMinutes = isCompleted ? rule.rewardMinutes : 0;

      if (isCompleted) {
        totalEarned += rule.rewardMinutes;
      }

      return {
        ruleId: rule.id,
        rule,
        currentValue,
        targetValue: rule.threshold,
        progress,
        isCompleted,
        earnedMinutes,
      };
    });

    set({ progress: progressList, earnedMinutes: totalEarned });
  },

  clearError: () => set({ error: null }),
}));
