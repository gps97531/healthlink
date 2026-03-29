import React, { useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card, ProgressRing } from '../../src/components/common';
import { useHealthStore } from '../../src/stores/healthStore';
import { useSocialStore } from '../../src/stores/socialStore';
import { useRulesStore } from '../../src/stores/rulesStore';
import { colors, calculateHealthScore, minutesToHoursDisplay, calculateProgress } from '../../src/utils';

export default function DashboardScreen() {
  const { todayData, goals, fetchTodayData } = useHealthStore();
  const { todayUsage, fetchTodayUsage } = useSocialStore();
  const { rules, progress, earnedMinutes, calculateProgress: calcRuleProgress } = useRulesStore();
  const [refreshing, setRefreshing] = React.useState(false);

  useEffect(() => {
    fetchTodayData();
    fetchTodayUsage();
  }, []);

  useEffect(() => {
    if (todayData) {
      calcRuleProgress({
        steps: todayData.steps,
        sleepHours: todayData.sleepHours,
        heartRate: todayData.heartRate,
      });
    }
  }, [todayData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchTodayData(), fetchTodayUsage()]);
    setRefreshing(false);
  };

  const healthScore = todayData
    ? calculateHealthScore(todayData.steps, todayData.sleepHours, goals.steps, goals.sleepHours)
    : 0;

  const socialUsed = todayUsage?.totalMinutes || 0;
  const remainingMinutes = Math.max(earnedMinutes - socialUsed, 0);
  const completedRules = progress.filter((p) => p.isCompleted).length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>HabitLink</Text>
          <Text style={styles.subtitle}>Health + Social Balance</Text>
        </View>

        {/* Health Score Ring */}
        <Card variant="elevated" style={styles.scoreCard}>
          <View style={styles.scoreContainer}>
            <ProgressRing
              progress={healthScore}
              size={140}
              strokeWidth={14}
              color={healthScore >= 70 ? colors.success : healthScore >= 40 ? colors.warning : colors.error}
              value={`${healthScore}`}
              label="Health Score"
            />
            <View style={styles.scoreDetails}>
              <View style={styles.scoreItem}>
                <Ionicons name="footsteps" size={24} color={colors.primary} />
                <Text style={styles.scoreValue}>{todayData?.steps?.toLocaleString() || 0}</Text>
                <Text style={styles.scoreLabel}>steps</Text>
              </View>
              <View style={styles.scoreItem}>
                <Ionicons name="moon" size={24} color={colors.secondary} />
                <Text style={styles.scoreValue}>{todayData?.sleepHours || 0}h</Text>
                <Text style={styles.scoreLabel}>sleep</Text>
              </View>
            </View>
          </View>
        </Card>

        {/* Time Bank */}
        <Card style={styles.timeBankCard}>
          <View style={styles.timeBankHeader}>
            <Ionicons name="time" size={24} color={colors.success} />
            <Text style={styles.timeBankTitle}>Social Media Time Bank</Text>
          </View>
          <View style={styles.timeBankStats}>
            <View style={styles.timeBankItem}>
              <Text style={styles.timeBankValue}>{minutesToHoursDisplay(earnedMinutes)}</Text>
              <Text style={styles.timeBankLabel}>Earned</Text>
            </View>
            <View style={styles.timeBankDivider} />
            <View style={styles.timeBankItem}>
              <Text style={[styles.timeBankValue, { color: colors.warning }]}>
                {minutesToHoursDisplay(socialUsed)}
              </Text>
              <Text style={styles.timeBankLabel}>Used</Text>
            </View>
            <View style={styles.timeBankDivider} />
            <View style={styles.timeBankItem}>
              <Text style={[styles.timeBankValue, { color: colors.success }]}>
                {minutesToHoursDisplay(remainingMinutes)}
              </Text>
              <Text style={styles.timeBankLabel}>Remaining</Text>
            </View>
          </View>
        </Card>

        {/* Rules Progress */}
        <Card>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Today's Challenges</Text>
            <Text style={styles.sectionBadge}>{completedRules}/{progress.length}</Text>
          </View>
          {progress.map((p) => (
            <View key={p.ruleId} style={styles.ruleItem}>
              <View style={styles.ruleInfo}>
                <Ionicons
                  name={p.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={p.isCompleted ? colors.success : colors.textSecondary}
                />
                <Text style={[styles.ruleName, p.isCompleted && styles.ruleCompleted]}>
                  {p.rule.name}
                </Text>
              </View>
              <View style={styles.ruleProgress}>
                <View style={styles.progressBar}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${p.progress}%`,
                        backgroundColor: p.isCompleted ? colors.success : colors.primary,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.ruleReward}>+{p.rule.rewardMinutes}m</Text>
              </View>
            </View>
          ))}
        </Card>
      </ScrollView>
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
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.text,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 4,
  },
  scoreCard: {
    marginBottom: 16,
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  scoreDetails: {
    gap: 24,
  },
  scoreItem: {
    alignItems: 'center',
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 4,
  },
  scoreLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  timeBankCard: {
    marginBottom: 16,
  },
  timeBankHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  timeBankTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  timeBankStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  timeBankItem: {
    alignItems: 'center',
    flex: 1,
  },
  timeBankValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
  },
  timeBankLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  timeBankDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  sectionBadge: {
    fontSize: 14,
    color: colors.success,
    fontWeight: '600',
  },
  ruleItem: {
    marginBottom: 12,
  },
  ruleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  ruleName: {
    fontSize: 14,
    color: colors.text,
  },
  ruleCompleted: {
    textDecorationLine: 'line-through',
    color: colors.textSecondary,
  },
  ruleProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: colors.surfaceLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  ruleReward: {
    fontSize: 12,
    color: colors.success,
    fontWeight: '600',
    width: 40,
  },
});
