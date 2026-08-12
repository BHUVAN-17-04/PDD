import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService, UserProfile } from '../services/authService';
import { complaintService, Complaint } from '../services/complaintService';
import { notificationService, AppNotification } from '../services/notificationService';
import { setLanguage as seti18nLanguage, getLanguage as geti18nLanguage } from '../translations/i18n';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AppContextType {
  user: any | null;
  profile: UserProfile | null;
  language: string;
  drafts: Complaint[];
  notifications: AppNotification[];
  isLoading: boolean;
  isOnboardingCompleted: boolean;
  completeOnboarding: () => Promise<void>;
  /** Returns role + accountType so the caller can route without email comparison */
  loginWithEmailAndPIN: (email: string, pin: string) => Promise<{
    success: boolean;
    error?: string;
    role?: string;
    accountType?: string;
  }>;
  logout: () => Promise<void>;
  updateProfile: (profileData: UserProfile) => Promise<{ success: boolean; error?: string }>;
  changeLanguage: (lang: string) => Promise<void>;
  refreshDrafts: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  addNotification: (title: string, message: string, type: AppNotification['notification_type'], complaintId?: string) => Promise<void>;
  setUserFromEmailLink: (profile: UserProfile) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const ONBOARDING_KEY = 'grammapp_onboarding_completed';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [language, setLanguage] = useState<string>('en');
  const [drafts, setDrafts] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isOnboardingCompleted, setIsOnboardingCompleted] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Load onboarding state
        const onboarding = await AsyncStorage.getItem(ONBOARDING_KEY);
        setIsOnboardingCompleted(onboarding === 'true');

        // Load language preference
        const savedLang = await AsyncStorage.getItem('grammapp_preferred_language');
        const lang = savedLang || 'en';
        setLanguage(lang);
        seti18nLanguage(lang);

        // Load user session
        const sessionUser = await authService.getCurrentUser();
        if (sessionUser) {
          setUser(sessionUser);
          const userProfile = await authService.getProfile(sessionUser.id);
          if (userProfile) {
            setProfile(userProfile);
            // Apply language preference from profile if set
            if (userProfile.preferred_language && userProfile.preferred_language !== lang) {
              setLanguage(userProfile.preferred_language);
              seti18nLanguage(userProfile.preferred_language);
            }
          }
        }

        // Fetch user drafts
        const localDrafts = sessionUser?.id ? await complaintService.getOfflineDrafts(sessionUser.id) : [];
        setDrafts(localDrafts);

        // Fetch notifications
        const notifs = await notificationService.getNotifications();
        setNotifications(notifs);
      } catch (err) {
        console.warn('App initialization error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();
  }, []);

  const completeOnboarding = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    setIsOnboardingCompleted(true);
  };

  const loginWithEmailAndPIN = async (email: string, pin: string) => {
    const res = await authService.loginWithEmailAndPIN(email, pin);
    if (res.success && res.profile) {
      setUser({ id: res.profile.id, email });
      setProfile(res.profile);
      const localDrafts = await complaintService.getOfflineDrafts(res.profile.id);
      setDrafts(localDrafts);
      // Return role info so the caller can route WITHOUT comparing email strings
      const role = (res.profile as any).role || 'citizen';
      const accountType = (res.profile as any).account_type || 'citizen';
      return { success: true, role, accountType };
    }
    return { success: false, error: res.error };
  };

  // Called after email link verification completes (deep link handler)
  const setUserFromEmailLink = async (verifiedProfile: UserProfile) => {
    setUser({ id: verifiedProfile.id, email: verifiedProfile.email });
    setProfile(verifiedProfile);
    const localDrafts = await complaintService.getOfflineDrafts(verifiedProfile.id);
    setDrafts(localDrafts);
  };

  const logout = async () => {
    await authService.signOut();
    setUser(null);
    setProfile(null);
    setDrafts([]);
    setNotifications([]);
  };

  const updateProfile = async (profileData: UserProfile) => {
    const res = await authService.saveProfile(profileData);
    if (res.success) {
      setProfile(profileData);
      // Also set user in context if not already set
      if (profileData.id) {
        setUser({ id: profileData.id, email: profileData.email });
      }
      if (profileData.preferred_language !== language) {
        await changeLanguage(profileData.preferred_language);
      }
      return { success: true };
    }
    return { success: false, error: res.error };
  };

  const changeLanguage = async (lang: string) => {
    // 1. Instantly update react states and i18n variables synchronously
    setLanguage(lang);
    seti18nLanguage(lang);
    if (profile) {
      const updated = { ...profile, preferred_language: lang };
      setProfile(updated);
    }

    // 2. Perform disk and db writes in the background without blocking the UI
    try {
      await AsyncStorage.setItem('grammapp_preferred_language', lang);
      if (profile) {
        const updated = { ...profile, preferred_language: lang };
        await authService.saveProfile(updated);
      }
    } catch (err) {
      console.warn('Failed to save language preferences:', err);
    }
  };

  const refreshDrafts = async () => {
    const activeId = profile?.id || user?.id || '';
    const localDrafts = activeId ? await complaintService.getOfflineDrafts(activeId) : [];
    setDrafts(localDrafts);
  };

  const refreshNotifications = async () => {
    const notifs = await notificationService.getNotifications();
    setNotifications(notifs);
  };

  const addNotification = async (
    title: string,
    message: string,
    type: AppNotification['notification_type'],
    complaintId?: string
  ) => {
    await notificationService.addNotification(title, message, type, complaintId);
    await refreshNotifications();
  };

  return (
    <AppContext.Provider
      value={{
        user,
        profile,
        language,
        drafts,
        notifications,
        isLoading,
        isOnboardingCompleted,
        completeOnboarding,
        loginWithEmailAndPIN,
        logout,
        updateProfile,
        changeLanguage,
        refreshDrafts,
        refreshNotifications,
        addNotification,
        setUserFromEmailLink,
      }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
