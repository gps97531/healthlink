import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card, Button, ProgressRing } from '../../src/components/common';
import { useHealthStore } from '../../src/stores/healthStore';
import { usePedometer } from '../../src/hooks/usePedometer';
import { colors, calculateProgress } from '../../src/utils';

export default function HealthScreen() {
  const { todayData, goals, updateSteps, updateSleep, updateHeartRate } = useHealthStore();
  const pedometer = usePedometer();
  
  const [sleepInput, setSleepInput] = useState('');
  const [heartRateInput, setHeartRateInput] = useState('');
  const [showSleepInput, setShowSleepInput] = useState(false);
  const [showHeartRateInput, setShowHeartRateInput] = useState(false);

  // Sync pedometer steps with store
  useEffect(() => {
    if (pedometer.steps > 0 && pedometer.steps !== todayData?.steps) {
      updateSteps(pedometer.steps);
    }
  }, [pedometer.steps]);

  const handleSleepSave = () => {
    const hours = parseFloat(sleepInput);
    if (!isNaN(hours) && hours >= 0 && hours <= 24) {
      updateSleep(hours);
      setSleepInput('');
      setShowSleepInput(false);
    }
  };

  const handleHeartRateSave = () => {
    const rate = parseInt(heartRateInput);
    if (!isNaN(rate) && rate >= 30 && rate <= 250) {
      updateHeartRate(rate);
      setHeartRateInput('');
      setShowHeartRateInput(false);
    }
  };

  const quickSleepOptions = [6, 7, 8, 9];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Health Tracking</Text>
          <Text style={styles.subtitle}>Monitor your daily health metrics</Text>
        </View>

        {/* Steps Card */}
        <Card variant="elevated">
          <View style={styles.metricHeader}>
            <View style={styles.metricTitleRow}>
              <Ionicons name="footsteps" size={28} color={colors.primary} />
              <Text style={styles.metricTitle}>Steps</Text>
            </View>
            {pedometer.isAvailable ? (
              <View style={styles.liveIndicator}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>Live</Text>
              </View>
            ) : (
              <Text style={styles.simulatedText}>
                {Platform.OS === 'web' ? 'Web Preview' : 'Manual'}
              </Text>
            )}
          </View>
          
          <View style={styles.metricContent}>
            <ProgressRing
              progress={calculateProgress(todayData?.steps || 0, goals.steps)}
              size={120}
              strokeWidth={12}
              color={colors.primary}
              value={(todayData?.steps || 0).toLocaleString()}
              label={`/ ${goals.steps.toLocaleString()}`}
            />
            <View style={styles.metricStats}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {calculateProgress(todayData?.steps || 0, goals.steps)}%
                </Text>
                <Text style={styles.statLabel}>of goal</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {Math.max(goals.steps - (todayData?.steps || 0), 0).toLocaleString()}
                </Text>
                <Text style={styles.statLabel}>remaining</Text>
              </View>
            </View>
          </View>

          {/* Manual step input for web/testing */}
          {!pedometer.isAvailable && (
            <View style={styles.manualInput}>
              <Text style={styles.manualLabel}>Add steps manually:</Text>
              <View style={styles.quickButtons}>
                {[1000, 2500, 5000].map((steps) => (
                  <TouchableOpacity
                    key={steps}
                    style={styles.quickButton}
                    onPress={() => updateSteps((todayData?.steps || 0) + steps)}
                  >
                    <Text style={styles.quickButtonText}>+{steps}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </Card>

        {/* Sleep Card */}
        <Card>
          <View style={styles.metricHeader}>
            <View style={styles.metricTitleRow}>
              <Ionicons name="moon" size={28} color={colors.secondary} />
              <Text style={styles.metricTitle}>Sleep</Text>
            </View>
            <TouchableOpacity onPress={() => setShowSleepInput(!showSleepInput)}>
              <Ionicons name="add-circle" size={28} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.sleepDisplay}>
            <Text style={styles.sleepValue}>{todayData?.sleepHours || 0}</Text>
            <Text style={styles.sleepUnit}>hours</Text>
            <View style={styles.sleepGoal}>
              <Ionicons name="flag" size={16} color={colors.success} />
              <Text style={styles.sleepGoalText}>Goal: {goals.sleepHours}h</Text>
            </View>
          </View>

          {showSleepInput && (
            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Quick Log:</Text>
              <View style={styles.quickButtons}>
                {quickSleepOptions.map((hours) => (
                  <TouchableOpacity
                    key={hours}
                    style={[
                      styles.quickButton,
                      todayData?.sleepHours === hours && styles.quickButtonActive,
                    ]}
                    onPress={() => updateSleep(hours)}
                  >
                    <Text
                      style={[
                        styles.quickButtonText,
                        todayData?.sleepHours === hours && styles.quickButtonTextActive,
                      ]}
                    >
                      {hours}h
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.customInputRow}>
                <TextInput
                  style={styles.textInput}
                  value={sleepInput}
                  onChangeText={setSleepInput}
                  placeholder="Custom hours"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="decimal-pad"
                />
                <Button title="Save" size="small" onPress={handleSleepSave} />
              </View>
            </View>
          )}
        </Card>

        {/* Heart Rate Card */}
        <Card>
          <View style={styles.metricHeader}>
            <View style={styles.metricTitleRow}>
              <Ionicons name="heart" size={28} color={colors.error} />
              <Text style={styles.metricTitle}>Heart Rate</Text>
            </View>
            <TouchableOpacity onPress={() => setShowHeartRateInput(!showHeartRateInput)}>
              <Ionicons name="add-circle" size={28} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.heartRateDisplay}>
            <Text style={styles.heartRateValue}>
              {todayData?.heartRate || '--'}
            </Text>
            <Text style={styles.heartRateUnit}>BPM</Text>
          </View>

          {showHeartRateInput && (
            <View style={styles.inputSection}>
              <View style={styles.customInputRow}>
                <TextInput
                  style={[styles.textInput, { flex: 1 }]}
                  value={heartRateInput}
                  onChangeText={setHeartRateInput}
                  placeholder="Enter BPM (30-250)"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="number-pad"
                />
                <Button title="Save" size="small" onPress={handleHeartRateSave} />
              </View>
            </View>
          )}

          <Text style={styles.healthKitNote}>
            <Ionicons name="information-circle" size={14} color={colors.textSecondary} />
            {' '}Heart rate auto-sync requires HealthKit (production build)
          </Text>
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
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  metricTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  metricTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.success + '20',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  liveText: {
    fontSize: 12,
    color: colors.success,
    fontWeight: '600',
  },
  simulatedText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  metricContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  metricStats: {
    gap: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  manualInput: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  manualLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  quickButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  quickButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surfaceLight,
    borderRadius: 8,
  },
  quickButtonActive: {
    backgroundColor: colors.primary,
  },
  quickButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  quickButtonTextActive: {
    color: colors.text,
  },
  sleepDisplay: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  sleepValue: {
    fontSize: 64,
    fontWeight: 'bold',
    color: colors.text,
  },
  sleepUnit: {
    fontSize: 18,
    color: colors.textSecondary,
  },
  sleepGoal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  sleepGoalText: {
    fontSize: 14,
    color: colors.success,
  },
  inputSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  inputLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  customInputRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  textInput: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: colors.text,
    fontSize: 16,
  },
  heartRateDisplay: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  heartRateValue: {
    fontSize: 56,
    fontWeight: 'bold',
    color: colors.text,
  },
  heartRateUnit: {
    fontSize: 18,
    color: colors.textSecondary,
  },
  healthKitNote: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 16,
  },
});
