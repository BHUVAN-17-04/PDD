import React from 'react';
import { Tabs, useRouter, usePathname } from 'expo-router';
import { StyleSheet, View, Text, Pressable, useWindowDimensions, Platform, useColorScheme } from 'react-native';
import { Colors, Spacing } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { t } from '../../translations/i18n';
import { useApp } from '../../contexts/AppContext';

export default function TabsLayout() {
  const { width } = useWindowDimensions();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const router = useRouter();
  const pathname = usePathname();
  const { profile, language } = useApp();

  const isWebLarge = Platform.OS === 'web' && width >= 768;

  const tabItems = [
    { name: 'home', path: '/(tabs)/home', label: t('tabs.home'), icon: 'home' as const, color: '#10B981', glow: 'rgba(16, 185, 129, 0.45)' },
    { name: 'report', path: '/(tabs)/report', label: t('tabs.report'), icon: 'camera' as const, color: '#F59E0B', glow: 'rgba(245, 158, 11, 0.45)' },
    { name: 'map', path: '/(tabs)/map', label: t('tabs.map'), icon: 'map' as const, color: '#0EA5E9', glow: 'rgba(14, 165, 233, 0.45)' },
    { name: 'complaints', path: '/(tabs)/complaints', label: t('tabs.complaints'), icon: 'document-text' as const, color: '#6366F1', glow: 'rgba(99, 102, 241, 0.45)' },
    { name: 'profile', path: '/(tabs)/profile', label: t('tabs.profile'), icon: 'person' as const, color: '#EC4899', glow: 'rgba(236, 72, 153, 0.45)' },
  ];

  if (isWebLarge) {
    // Return a responsive Web Sidebar layout
    return (
      <View style={[styles.webContainer, { backgroundColor: colors.background }]}>
        {/* Sidebar */}
        <View style={[styles.sidebar, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <View style={styles.sidebarHeader}>
            <View style={[styles.sidebarLogo, { backgroundColor: colors.primary }]}>
              <Ionicons name="home-sharp" size={24} color={colors.white} />
            </View>
            <View>
              <Text style={[styles.sidebarTitle, { color: colors.primary }]}>GrammApp</Text>
              <Text style={[styles.sidebarSubtitle, { color: colors.textSecondary }]}>
                {profile?.village || 'Village'}
              </Text>
            </View>
          </View>

          <View style={styles.sidebarMenu}>
            {tabItems.map((item) => {
              const isActive = pathname === item.path || (item.name === 'home' && pathname === '/(tabs)');
              return (
                <Pressable
                  key={item.name}
                  onPress={() => router.push(item.path as any)}
                  style={({ pressed, hovered }: any) => [
                    styles.sidebarMenuItem,
                    isActive && { backgroundColor: item.color + '1A', borderColor: item.color + '40', borderWidth: 1 },
                    hovered && {
                      boxShadow: `0 0 18px ${item.glow}`,
                      borderColor: item.color,
                      transform: [{ translateX: 4 }],
                    },
                    pressed && { opacity: 0.7 },
                  ]}>
                  <Ionicons
                    name={isActive ? item.icon : (`${item.icon}-outline` as any)}
                    size={22}
                    color={isActive ? item.color : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.sidebarMenuLabel,
                      { color: isActive ? item.color : colors.text, fontWeight: isActive ? '800' : '500' },
                    ]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.sidebarFooter}>
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
              © 2026 GrammApp Project
            </Text>
          </View>
        </View>

        {/* Dynamic screen content frame */}
        <View style={styles.webContent}>
          <Tabs screenOptions={{ headerShown: false, tabBarStyle: { display: 'none' } }} />
        </View>
      </View>
    );
  }

  // Standard Mobile Bottom Navigation Tab Layout
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.cardBg,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: Platform.OS === 'ios' ? 88 : 68,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'ios' ? 28 : 10,
          paddingHorizontal: 0,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          marginTop: 2,
        },
        tabBarIconStyle: {
          marginBottom: 0,
        },
      }}>
      <Tabs.Screen
        name="home"
        options={{
          title: t('tabs.home'),
          tabBarActiveTintColor: '#10B981',
          tabBarIcon: ({ focused }) => (
            <Ionicons name={focused ? 'home' : 'home-outline'} size={22} color={focused ? '#10B981' : colors.textSecondary} />
          ),
        }}
      />
      <Tabs.Screen
        name="report"
        options={{
          title: t('tabs.report'),
          tabBarActiveTintColor: '#F59E0B',
          tabBarIcon: ({ focused }) => (
            <Ionicons name={focused ? 'camera' : 'camera-outline'} size={22} color={focused ? '#F59E0B' : colors.textSecondary} />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: t('tabs.map'),
          tabBarActiveTintColor: '#0EA5E9',
          tabBarIcon: ({ focused }) => (
            <Ionicons name={focused ? 'map' : 'map-outline'} size={22} color={focused ? '#0EA5E9' : colors.textSecondary} />
          ),
        }}
      />
      <Tabs.Screen
        name="complaints"
        options={{
          title: t('tabs.complaints'),
          tabBarActiveTintColor: '#6366F1',
          tabBarIcon: ({ focused }) => (
            <Ionicons name={focused ? 'document-text' : 'document-text-outline'} size={22} color={focused ? '#6366F1' : colors.textSecondary} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          tabBarActiveTintColor: '#EC4899',
          tabBarIcon: ({ focused }) => (
            <Ionicons name={focused ? 'person' : 'person-outline'} size={22} color={focused ? '#EC4899' : colors.textSecondary} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  webContainer: {
    flex: 1,
    flexDirection: 'row',
    height: '100%',
  },
  sidebar: {
    width: 260,
    borderRightWidth: 1,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
    justifyContent: 'space-between',
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.five,
  },
  sidebarLogo: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sidebarTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  sidebarSubtitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  sidebarMenu: {
    flex: 1,
    gap: Spacing.one,
  },
  sidebarMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.two,
    gap: Spacing.two,
  },
  sidebarMenuLabel: {
    fontSize: 16,
  },
  sidebarFooter: {
    paddingTop: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    alignItems: 'center',
  },
  webContent: {
    flex: 1,
    height: '100%',
  },
});
