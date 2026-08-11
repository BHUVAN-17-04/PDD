import React from 'react';
import { StyleSheet, Text, View, ViewStyle, useColorScheme } from 'react-native';
import { Colors, Spacing } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';

import { t } from '../../translations/i18n';

interface BadgeProps {
  type: 'severity' | 'status';
  value: string;
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({ type, value, style }) => {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const getSeverityStyles = (val: string) => {
    switch (val) {
      case 'Critical':
        return {
          bgColor: colors.critical + '1A', // 10% opacity
          color: colors.critical,
          icon: 'alert-circle-sharp' as const,
        };
      case 'High':
        return {
          bgColor: colors.high + '1A',
          color: colors.high,
          icon: 'warning-sharp' as const,
        };
      case 'Medium':
        return {
          bgColor: colors.medium + '1A',
          color: colors.medium,
          icon: 'information-circle-sharp' as const,
        };
      case 'Low':
      default:
        return {
          bgColor: colors.low + '1A',
          color: colors.low,
          icon: 'checkmark-circle-sharp' as const,
        };
    }
  };

  const getStatusStyles = (val: string) => {
    switch (val) {
      case 'Draft':
        return {
          bgColor: colors.backgroundElement,
          color: colors.textSecondary,
          icon: 'document-text-sharp' as const,
        };
      case 'Under Review':
      case 'Submitted':
      case 'Received':
      case 'Assigned':
        return {
          bgColor: '#F59E0B25', // Orange
          color: '#F59E0B',
          icon: 'eye-sharp' as const,
        };
      case 'Work in Progress':
      case 'In Progress':
        return {
          bgColor: '#EAB30825', // Yellow
          color: '#D97706', // High visibility amber/yellow
          icon: 'hammer-sharp' as const,
        };
      case 'Work Completed':
      case 'Resolved':
        return {
          bgColor: '#10B98125', // Green
          color: '#10B981',
          icon: 'checkbox-sharp' as const,
        };
      case 'Rejected':
      default:
        return {
          bgColor: '#EF444425', // Red
          color: '#EF4444',
          icon: 'close-circle-sharp' as const,
        };
    }
  };

  const getStatusLabel = (val: string) => {
    if (val === 'Under Review' || val === 'Submitted' || val === 'Received' || val === 'Assigned') return t('status.underReview');
    if (val === 'Work in Progress' || val === 'In Progress') return t('status.workInProgress');
    if (val === 'Work Completed' || val === 'Resolved') return t('status.workCompleted');
    if (val === 'Rejected') return t('status.rejected');
    if (val === 'Draft') return t('status.draft');
    return val;
  };

  const badgeProps = type === 'severity' ? getSeverityStyles(value) : getStatusStyles(value);
  const displayVal = type === 'severity' ? t(`severities.${value}`) : getStatusLabel(value);

  return (
    <View style={[styles.badge, { backgroundColor: badgeProps.bgColor }, style]}>
      <Ionicons name={badgeProps.icon} size={14} color={badgeProps.color} style={styles.icon} />
      <Text style={[styles.text, { color: badgeProps.color }]}>{displayVal}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
    borderRadius: Spacing.three,
  },
  icon: {
    marginRight: 4,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
});
