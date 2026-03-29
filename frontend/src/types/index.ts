// Health Types
export interface HealthData {
  id: string;
  date: string; // ISO date string
  steps: number;
  sleepHours: number;
  heartRate: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface HealthGoal {
  steps: number;
  sleepHours: number;
  heartRate?: { min: number; max: number };
}

// Social Media Types
export type SocialPlatform = 'instagram' | 'twitter' | 'tiktok' | 'facebook' | 'youtube' | 'other';

export interface SocialSession {
  id: string;
  platform: SocialPlatform;
  startTime: string;
  endTime?: string;
  duration: number; // in minutes
  date: string;
}

export interface DailySocialUsage {
  date: string;
  totalMinutes: number;
  sessions: SocialSession[];
  byPlatform: Record<SocialPlatform, number>;
}

// Rules Types
export type RuleType = 'unlock' | 'limit' | 'reward';
export type RuleMetric = 'steps' | 'sleep' | 'heartRate';

export interface Rule {
  id: string;
  name: string;
  type: RuleType;
  metric: RuleMetric;
  threshold: number;
  rewardMinutes: number; // Social media minutes earned/allowed
  platform?: SocialPlatform; // Optional: specific platform or all
  isActive: boolean;
  createdAt: string;
}

export interface RuleProgress {
  ruleId: string;
  rule: Rule;
  currentValue: number;
  targetValue: number;
  progress: number; // 0-100
  isCompleted: boolean;
  earnedMinutes: number;
}

// Dashboard Types
export interface DailyStats {
  date: string;
  health: {
    steps: number;
    sleepHours: number;
    heartRate: number | null;
    score: number; // 0-100
  };
  social: {
    totalMinutes: number;
    earnedMinutes: number;
    remainingMinutes: number;
  };
  rulesCompleted: number;
  totalRules: number;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
