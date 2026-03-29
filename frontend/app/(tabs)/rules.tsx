import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card, Button } from '../../src/components/common';
import { useRulesStore } from '../../src/stores/rulesStore';
import { Rule, RuleType, RuleMetric } from '../../src/types';
import { colors } from '../../src/utils';

const ruleTypes: { id: RuleType; label: string; description: string }[] = [
  { id: 'unlock', label: 'Unlock', description: 'Earn social media time by hitting goals' },
  { id: 'reward', label: 'Bonus', description: 'Get extra time for achievements' },
  { id: 'limit', label: 'Limit', description: 'Restrict time until goal is met' },
];

const ruleMetrics: { id: RuleMetric; label: string; icon: string; unit: string }[] = [
  { id: 'steps', label: 'Steps', icon: 'footsteps', unit: 'steps' },
  { id: 'sleep', label: 'Sleep', icon: 'moon', unit: 'hours' },
  { id: 'heartRate', label: 'Heart Rate', icon: 'heart', unit: 'BPM' },
];

export default function RulesScreen() {
  const { rules, createRule, updateRule, deleteRule, toggleRule } = useRulesStore();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);
  
  // Form state
  const [name, setName] = useState('');
  const [type, setType] = useState<RuleType>('unlock');
  const [metric, setMetric] = useState<RuleMetric>('steps');
  const [threshold, setThreshold] = useState('');
  const [rewardMinutes, setRewardMinutes] = useState('');

  const resetForm = () => {
    setName('');
    setType('unlock');
    setMetric('steps');
    setThreshold('');
    setRewardMinutes('');
    setEditingRule(null);
  };

  const handleOpenCreate = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const handleOpenEdit = (rule: Rule) => {
    setEditingRule(rule);
    setName(rule.name);
    setType(rule.type);
    setMetric(rule.metric);
    setThreshold(rule.threshold.toString());
    setRewardMinutes(rule.rewardMinutes.toString());
    setShowCreateModal(true);
  };

  const handleSave = () => {
    const thresholdNum = parseFloat(threshold);
    const rewardNum = parseInt(rewardMinutes);

    if (!name.trim() || isNaN(thresholdNum) || isNaN(rewardNum)) {
      return;
    }

    const ruleData = {
      name: name.trim(),
      type,
      metric,
      threshold: thresholdNum,
      rewardMinutes: rewardNum,
      isActive: true,
    };

    if (editingRule) {
      updateRule(editingRule.id, ruleData);
    } else {
      createRule(ruleData);
    }

    setShowCreateModal(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    deleteRule(id);
  };

  const getMetricInfo = (metricId: RuleMetric) =>
    ruleMetrics.find((m) => m.id === metricId);

  const getTypeColor = (typeId: RuleType) => {
    switch (typeId) {
      case 'unlock':
        return colors.primary;
      case 'reward':
        return colors.success;
      case 'limit':
        return colors.warning;
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Rules</Text>
            <Text style={styles.subtitle}>Connect health goals to social media time</Text>
          </View>
          <TouchableOpacity style={styles.addButton} onPress={handleOpenCreate}>
            <Ionicons name="add" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Rules List */}
        {rules.map((rule) => {
          const metricInfo = getMetricInfo(rule.metric);
          return (
            <Card key={rule.id} style={styles.ruleCard}>
              <View style={styles.ruleHeader}>
                <View style={styles.ruleInfo}>
                  <View style={[styles.typeBadge, { backgroundColor: getTypeColor(rule.type) }]}>
                    <Text style={styles.typeBadgeText}>{rule.type.toUpperCase()}</Text>
                  </View>
                  <Text style={styles.ruleName}>{rule.name}</Text>
                </View>
                <Switch
                  value={rule.isActive}
                  onValueChange={() => toggleRule(rule.id)}
                  trackColor={{ false: colors.surfaceLight, true: colors.primary + '60' }}
                  thumbColor={rule.isActive ? colors.primary : colors.textSecondary}
                />
              </View>

              <View style={styles.ruleDetails}>
                <View style={styles.ruleDetail}>
                  <Ionicons
                    name={metricInfo?.icon as any || 'analytics'}
                    size={20}
                    color={colors.textSecondary}
                  />
                  <Text style={styles.ruleDetailText}>
                    {rule.threshold.toLocaleString()} {metricInfo?.unit}
                  </Text>
                </View>
                <Ionicons name="arrow-forward" size={20} color={colors.textSecondary} />
                <View style={styles.ruleDetail}>
                  <Ionicons name="time" size={20} color={colors.success} />
                  <Text style={[styles.ruleDetailText, { color: colors.success }]}>
                    +{rule.rewardMinutes} min
                  </Text>
                </View>
              </View>

              <View style={styles.ruleActions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => handleOpenEdit(rule)}
                >
                  <Ionicons name="pencil" size={18} color={colors.primary} />
                  <Text style={[styles.actionText, { color: colors.primary }]}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => handleDelete(rule.id)}
                >
                  <Ionicons name="trash" size={18} color={colors.error} />
                  <Text style={[styles.actionText, { color: colors.error }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </Card>
          );
        })}

        {rules.length === 0 && (
          <Card style={styles.emptyCard}>
            <Ionicons name="bulb" size={48} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>No Rules Yet</Text>
            <Text style={styles.emptyText}>
              Create rules to link your health goals with social media time
            </Text>
            <Button title="Create First Rule" onPress={handleOpenCreate} style={styles.emptyButton} />
          </Card>
        )}
      </ScrollView>

      {/* Create/Edit Modal */}
      <Modal visible={showCreateModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingRule ? 'Edit Rule' : 'Create Rule'}
              </Text>
              <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              {/* Name Input */}
              <Text style={styles.inputLabel}>Rule Name</Text>
              <TextInput
                style={styles.textInput}
                value={name}
                onChangeText={setName}
                placeholder="e.g., 10K Steps Challenge"
                placeholderTextColor={colors.textSecondary}
              />

              {/* Rule Type */}
              <Text style={styles.inputLabel}>Rule Type</Text>
              <View style={styles.optionGrid}>
                {ruleTypes.map((t) => (
                  <TouchableOpacity
                    key={t.id}
                    style={[
                      styles.optionButton,
                      type === t.id && { borderColor: getTypeColor(t.id), backgroundColor: getTypeColor(t.id) + '20' },
                    ]}
                    onPress={() => setType(t.id)}
                  >
                    <Text
                      style={[
                        styles.optionLabel,
                        type === t.id && { color: getTypeColor(t.id) },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Metric */}
              <Text style={styles.inputLabel}>Health Metric</Text>
              <View style={styles.optionGrid}>
                {ruleMetrics.map((m) => (
                  <TouchableOpacity
                    key={m.id}
                    style={[
                      styles.optionButton,
                      metric === m.id && styles.optionButtonActive,
                    ]}
                    onPress={() => setMetric(m.id)}
                  >
                    <Ionicons
                      name={m.icon as any}
                      size={20}
                      color={metric === m.id ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.optionLabel,
                        metric === m.id && { color: colors.primary },
                      ]}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Threshold */}
              <Text style={styles.inputLabel}>
                Target ({getMetricInfo(metric)?.unit})
              </Text>
              <TextInput
                style={styles.textInput}
                value={threshold}
                onChangeText={setThreshold}
                placeholder={metric === 'steps' ? '10000' : metric === 'sleep' ? '8' : '70'}
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
              />

              {/* Reward */}
              <Text style={styles.inputLabel}>Reward (minutes)</Text>
              <TextInput
                style={styles.textInput}
                value={rewardMinutes}
                onChangeText={setRewardMinutes}
                placeholder="30"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
              />
            </ScrollView>

            <Button
              title={editingRule ? 'Save Changes' : 'Create Rule'}
              onPress={handleSave}
              style={styles.saveButton}
            />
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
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
  addButton: {
    width: 44,
    height: 44,
    backgroundColor: colors.primary,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ruleCard: {
    marginBottom: 12,
  },
  ruleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  ruleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.text,
  },
  ruleName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
  },
  ruleDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  ruleDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ruleDetailText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  ruleActions: {
    flexDirection: 'row',
    gap: 24,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  emptyButton: {
    paddingHorizontal: 32,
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
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '600',
    color: colors.text,
  },
  modalScroll: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 8,
    marginTop: 16,
  },
  textInput: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: colors.text,
    fontSize: 16,
  },
  optionGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  optionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionButtonActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '20',
  },
  optionLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  saveButton: {
    marginTop: 8,
  },
});
