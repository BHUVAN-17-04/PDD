import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const NOTIFICATIONS_LOCAL_KEY = 'grammapp_notifications_history';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  notification_type: 'Complaint Submitted' | 'Status Changed' | 'Response Received' | 'Draft Waiting' | 'Emergency Alert';
  complaint_id?: string;
  read: boolean;
  created_at: string;
}

// Setup notifications behavior for mobile
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    } as any),
  });
}

export const notificationService = {
  requestPermissions: async (): Promise<boolean> => {
    if (Platform.OS === 'web') return true;
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      return finalStatus === 'granted';
    } catch (err) {
      console.warn('Failed to get notification permissions:', err);
      return false;
    }
  },

  sendLocalNotification: async (title: string, body: string, data?: Record<string, any>) => {
    if (Platform.OS === 'web') {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, { body });
      } else {
        console.log(`Web Notification: [${title}] ${body}`);
      }
      return;
    }

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: data || {},
        },
        trigger: null, // deliver immediately
      });
    } catch (err) {
      console.warn('Failed to trigger notification:', err);
    }
  },

  getNotifications: async (): Promise<AppNotification[]> => {
    const cached = await AsyncStorage.getItem(NOTIFICATIONS_LOCAL_KEY);
    return cached ? JSON.parse(cached) : [];
  },

  addNotification: async (
    title: string,
    message: string,
    type: AppNotification['notification_type'],
    complaintId?: string
  ): Promise<AppNotification> => {
    const notifications = await notificationService.getNotifications();
    const newNotif: AppNotification = {
      id: Math.random().toString(36).substring(7),
      title,
      message,
      notification_type: type,
      complaint_id: complaintId,
      read: false,
      created_at: new Date().toISOString(),
    };

    notifications.unshift(newNotif);
    await AsyncStorage.setItem(NOTIFICATIONS_LOCAL_KEY, JSON.stringify(notifications));
    
    // Trigger system notification
    await notificationService.sendLocalNotification(title, message, { complaintId, type });
    
    return newNotif;
  },

  markAsRead: async (id: string): Promise<void> => {
    const notifications = await notificationService.getNotifications();
    const updated = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    await AsyncStorage.setItem(NOTIFICATIONS_LOCAL_KEY, JSON.stringify(updated));
  },

  markAllAsRead: async (): Promise<void> => {
    const notifications = await notificationService.getNotifications();
    const updated = notifications.map((n) => ({ ...n, read: true }));
    await AsyncStorage.setItem(NOTIFICATIONS_LOCAL_KEY, JSON.stringify(updated));
  },
};
