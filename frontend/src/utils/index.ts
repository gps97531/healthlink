import { format, parseISO, startOfDay, isToday, differenceInMinutes } from 'date-fns';

// Date utilities
export const formatDate = (date: string | Date): string => {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'yyyy-MM-dd');
};

export const formatDisplayDate = (date: string | Date): string => {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'MMM dd, yyyy');
};

export const formatTime = (date: string | Date): string => {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'HH:mm');
};

export const getTodayString = (): string => {
  return format(startOfDay(new Date()), 'yyyy-MM-dd');
};

export const isTodayDate = (date: string): boolean => {
  return isToday(parseISO(date));
};

// ID generation
export const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Time calculations
export const minutesToHoursDisplay = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
};

export const calculateDuration = (start: string, end: string): number => {
  return differenceInMinutes(parseISO(end), parseISO(start));
};

// Health score calculation
export const calculateHealthScore = (
  steps: number,
  sleepHours: number,
  stepGoal: number = 10000,
  sleepGoal: number = 8
): number => {
  const stepScore = Math.min((steps / stepGoal) * 50, 50);
  const sleepScore = Math.min((sleepHours / sleepGoal) * 50, 50);
  return Math.round(stepScore + sleepScore);
};

// Progress calculation
export const calculateProgress = (current: number, target: number): number => {
  if (target === 0) return 0;
  return Math.min(Math.round((current / target) * 100), 100);
};

// Colors
export const colors = {
  primary: '#6366F1',
  secondary: '#8B5CF6',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  background: '#0F172A',
  surface: '#1E293B',
  surfaceLight: '#334155',
  text: '#F8FAFC',
  textSecondary: '#94A3B8',
  border: '#475569',
  // Platform colors
  instagram: '#E1306C',
  twitter: '#1DA1F2',
  tiktok: '#000000',
  facebook: '#1877F2',
  youtube: '#FF0000',
  other: '#6B7280',
};

export const getPlatformColor = (platform: string): string => {
  return colors[platform as keyof typeof colors] || colors.other;
};
