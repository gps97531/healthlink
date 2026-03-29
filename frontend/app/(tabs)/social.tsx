import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card, Button } from '../../src/components/common';
import { useSocialStore } from '../../src/stores/socialStore';
import { useRulesStore } from '../../src/stores/rulesStore';
import { SocialPlatform } from '../../src/types';
import { colors, minutesToHoursDisplay, getPlatformColor } from '../../src/utils';

const platforms: { id: SocialPlatform; name: string; icon: string }[] = [
  { id: 'instagram', name: 'Instagram', icon: 'logo-instagram' },
  { id: 'twitter', name: 'Twitter/X', icon: 'logo-twitter' },
  { id: 'tiktok', name: 'TikTok', icon: 'musical-notes' },
  { id: 'facebook', name: 'Facebook', icon: 'logo-facebook' },
  { id: 'youtube', name: 'YouTube', icon: 'logo-youtube' },
  { id: 'other', name: 'Other', icon: 'apps' },
];

export default function SocialScreen() {
  const { todayUsage, activeSession, startSession, endSession, logManualSession, fetchTodayUsage } =
    useSocialStore();
  const { earnedMinutes } = useRulesStore();
  
  const [showLogModal, setShowLogModal] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<SocialPlatform | null>(null);
  const [sessionTimer, setSessionTimer] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    fetchTodayUsage();
  }, []);

  // Session timer
  useEffect(() => {
    if (activeSession) {
      timerRef.current = setInterval(() => {
        const start = new Date(activeSession.startTime).getTime();
        const now = Date.now();
        setSessionTimer(Math.floor((now - start) / 1000));
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      setSessionTimer(0);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [activeSession]);

  const formatTimer = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartSession = (platform: SocialPlatform) => {
    startSession(platform);
  };

  const handleEndSession = () => {
    endSession();
  };

  const handleQuickLog = (platform: SocialPlatform, minutes: number) => {
    logManualSession(platform, minutes);
    setShowLogModal(false);
    setSelectedPlatform(null);
  };

  const usedMinutes = todayUsage?.totalMinutes || 0;
  const remainingMinutes = Math.max(earnedMinutes - usedMinutes, 0);
  const isOverBudget = usedMinutes > earnedMinutes;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Social Media</Text>
          <Text style={styles.subtitle}>Track and manage your screen time</Text>
        </View>

        {/* Time Budget Card */}
        <Card variant="elevated" style={styles.budgetCard}>
          <View style={styles.budgetHeader}>
            <Text style={styles.budgetTitle}>Time Budget</Text>
            {isOverBudget && (
              <View style={styles.overBudgetBadge}>
                <Ionicons name="warning" size={14} color={colors.error} />
                <Text style={styles.overBudgetText}>Over Budget</Text>
              </View>
            )}
          </View>
          
          <View style={styles.budgetBar}>
            <View
              style={[
                styles.budgetFill,
                {
                  width: `${Math.min((usedMinutes / Math.max(earnedMinutes, 1)) * 100, 100)}%`,
                  backgroundColor: isOverBudget ? colors.error : colors.primary,
                },
              ]}
            />
          </View>
          
          <View style={styles.budgetStats}>
            <View style={styles.budgetStat}>
              <Text style={styles.budgetValue}>{minutesToHoursDisplay(usedMinutes)}</Text>
              <Text style={styles.budgetLabel}>Used</Text>
            </View>
            <View style={styles.budgetStat}>
              <Text style={[styles.budgetValue, { color: colors.success }]}>
                {minutesToHoursDisplay(earnedMinutes)}
              </Text>
              <Text style={styles.budgetLabel}>Earned</Text>
            </View>
            <View style={styles.budgetStat}>
              <Text
                style={[
                  styles.budgetValue,
                  { color: isOverBudget ? colors.error : colors.success },
                ]}
              >
                {isOverBudget ? `-${minutesToHoursDisplay(Math.abs(remainingMinutes))}` : minutesToHoursDisplay(remainingMinutes)}
              </Text>
              <Text style={styles.budgetLabel}>{isOverBudget ? 'Over' : 'Left'}</Text>
            </View>
          </View>
        </Card>

        {/* Active Session */}
        {activeSession && (
          <Card style={styles.activeSessionCard}>
            <View style={styles.activeSessionHeader}>
              <View style={styles.activeSessionInfo}>
                <View style={[styles.platformIcon, { backgroundColor: getPlatformColor(activeSession.platform) }]}>
                  <Ionicons
                    name={platforms.find((p) => p.id === activeSession.platform)?.icon as any || 'apps'}
                    size={24}
                    color={colors.text}
                  />
                </View>
                <View>
                  <Text style={styles.activeSessionPlatform}>
                    {platforms.find((p) => p.id === activeSession.platform)?.name}
                  </Text>
                  <Text style={styles.activeSessionLabel}>Active Session</Text>
                </View>
              </View>
              <View style={styles.timerContainer}>
                <Text style={styles.timerText}>{formatTimer(sessionTimer)}</Text>
              </View>
            </View>
            <Button
              title="End Session"
              variant="outline"
              onPress={handleEndSession}
              style={styles.endButton}
            />
          </Card>
        )}

        {/* Platform Selection */}
        <Card>
          <Text style={styles.sectionTitle}>
            {activeSession ? 'Other Platforms' : 'Start a Session'}
          </Text>
          <View style={styles.platformGrid}>
            {platforms.map((platform) => (
              <TouchableOpacity
                key={platform.id}
                style={[
                  styles.platformButton,
                  activeSession?.platform === platform.id && styles.platformButtonDisabled,
                ]}
                onPress={() => {
                  if (!activeSession) {
                    handleStartSession(platform.id);
                  }
                }}
                onLongPress={() => {
                  setSelectedPlatform(platform.id);
                  setShowLogModal(true);
                }}
                disabled={activeSession?.platform === platform.id}
              >
                <View
                  style={[
                    styles.platformIconSmall,
                    { backgroundColor: getPlatformColor(platform.id) },
                  ]}
                >
                  <Ionicons name={platform.icon as any} size={20} color={colors.text} />
                </View>
                <Text style={styles.platformName}>{platform.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.hint}>
            <Ionicons name="information-circle" size={14} color={colors.textSecondary} />
            {' '}Tap to start session • Long press to log manually
          </Text>
        </Card>

        {/* Today's Usage Breakdown */}
        <Card>
          <Text style={styles.sectionTitle}>Today's Breakdown</Text>
          {platforms.map((platform) => {
            const usage = todayUsage?.byPlatform[platform.id] || 0;
            if (usage === 0) return null;
            return (
              <View key={platform.id} style={styles.usageRow}>
                <View style={styles.usageInfo}>
                  <View
                    style={[
                      styles.usageDot,
                      { backgroundColor: getPlatformColor(platform.id) },
                    ]}
                  />
                  <Text style={styles.usageName}>{platform.name}</Text>
                </View>
                <Text style={styles.usageTime}>{minutesToHoursDisplay(usage)}</Text>
              </View>
            );
          })}
          {usedMinutes === 0 && (
            <Text style={styles.emptyText}>No usage recorded today</Text>
          )}
        </Card>
      </ScrollView>

      {/* Quick Log Modal */}
      <Modal visible={showLogModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Log {platforms.find((p) => p.id === selectedPlatform)?.name} Usage
              </Text>
              <TouchableOpacity onPress={() => setShowLogModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>Quick log past usage:</Text>
            <View style={styles.quickLogGrid}>
              {[5, 10, 15, 30, 45, 60].map((mins) => (
                <TouchableOpacity
                  key={mins}
                  style={styles.quickLogButton}
                  onPress={() => selectedPlatform && handleQuickLog(selectedPlatform, mins)}
                >
                  <Text style={styles.quickLogText}>{mins}m</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  budgetCard: {
    marginBottom: 16,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  budgetTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  overBudgetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.error + '20',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  overBudgetText: {
    fontSize: 12,
    color: colors.error,
    fontWeight: '600',
  },
  budgetBar: {
    height: 12,
    backgroundColor: colors.surfaceLight,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 16,
  },
  budgetFill: {
    height: '100%',
    borderRadius: 6,
  },
  budgetStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  budgetStat: {
    alignItems: 'center',
  },
  budgetValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
  },
  budgetLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  activeSessionCard: {
    backgroundColor: colors.primary + '20',
    borderColor: colors.primary,
    borderWidth: 1,
    marginBottom: 16,
  },
  activeSessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  activeSessionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  platformIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeSessionPlatform: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  activeSessionLabel: {
    fontSize: 12,
    color: colors.success,
  },
  timerContainer: {
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  timerText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  endButton: {
    borderColor: colors.error,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 16,
  },
  platformGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  platformButton: {
    width: '30%',
    alignItems: 'center',
    padding: 12,
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
  },
  platformButtonDisabled: {
    opacity: 0.5,
  },
  platformIconSmall: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  platformName: {
    fontSize: 12,
    color: colors.text,
    textAlign: 'center',
  },
  hint: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 16,
  },
  usageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  usageInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  usageDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  usageName: {
    fontSize: 16,
    color: colors.text,
  },
  usageTime: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 24,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 48,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
  },
  modalSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  quickLogGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickLogButton: {
    width: '30%',
    paddingVertical: 16,
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
    alignItems: 'center',
  },
  quickLogText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
});
