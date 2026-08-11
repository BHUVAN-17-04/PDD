import React, { useEffect } from 'react';
import { StyleSheet, Text, View, Pressable, ScrollView, SafeAreaView, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../contexts/AppContext';
import { Colors, Spacing } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { notificationService } from '../../services/notificationService';

export default function NotificationsScreen() {
  const { notifications, refreshNotifications } = useApp();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  useEffect(() => {
    // Mark all notifications as read when entering the inbox
    const markAllRead = async () => {
      await notificationService.markAllAsRead();
      await refreshNotifications();
    };
    markAllRead();
  }, []);

  const getIcon = (type: string) => {
    switch (type) {
      case 'Complaint Submitted':
        return { name: 'cloud-upload-sharp' as const, color: colors.secondary };
      case 'Status Changed':
        return { name: 'git-compare-sharp' as const, color: colors.primary };
      case 'Response Received':
        return { name: 'chatbubble-ellipses-sharp' as const, color: colors.accent };
      case 'Emergency Alert':
        return { name: 'alert-circle-sharp' as const, color: colors.critical };
      case 'Draft Waiting':
      default:
        return { name: 'document-text-sharp' as const, color: colors.textSecondary };
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      
      {/* Header */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/home'))}
          style={({ hovered }: any) => [
            styles.backBtn,
            { backgroundColor: colors.cardBg, borderColor: colors.border },
            hovered && { borderColor: colors.primary, boxShadow: '0 0 10px rgba(16,185,129,0.3)' },
          ]}>
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Notifications</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {notifications.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="notifications-off-outline" size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              You have no notifications yet.
            </Text>
          </View>
        ) : (
          notifications.map((n) => {
            const iconProps = getIcon(n.notification_type);
            return (
              <Pressable
                key={n.id}
                onPress={() => {
                  if (n.complaint_id) {
                    router.push(`/complaint/${n.complaint_id}`);
                  }
                }}
                style={[
                  styles.notificationCard,
                  { backgroundColor: colors.cardBg, borderColor: colors.border },
                  !n.read && { borderLeftWidth: 4, borderLeftColor: colors.primary }
                ]}>
                <View style={[styles.iconCircle, { backgroundColor: iconProps.color + '1A' }]}>
                  <Ionicons name={iconProps.name} size={20} color={iconProps.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.notifTitle, { color: colors.text }]}>{n.title}</Text>
                  <Text style={[styles.notifMsg, { color: colors.textSecondary }]}>{n.message}</Text>
                  <Text style={{ fontSize: 10, color: colors.textSecondary, marginTop: 4 }}>
                    {new Date(n.created_at).toLocaleString()}
                  </Text>
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.two,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  scrollContent: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.four,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: Spacing.six,
    marginTop: Spacing.four,
  },
  emptyText: {
    fontSize: 15,
    marginTop: Spacing.two,
  },
  notificationCard: {
    flexDirection: 'row',
    padding: Spacing.three,
    borderRadius: Spacing.two,
    borderWidth: 1,
    marginBottom: Spacing.two,
    gap: Spacing.two,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  notifMsg: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
});
