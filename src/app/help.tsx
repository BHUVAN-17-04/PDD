import React from 'react';
import { StyleSheet, Text, View, Pressable, ScrollView, SafeAreaView, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { t } from '../translations/i18n';
import { useApp } from '../contexts/AppContext';

export default function HelpScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const { language } = useApp();

  const useSteps = [
    {
      icon: 'camera-sharp' as const,
      color: '#3B82F6',
      bg: 'rgba(59, 130, 246, 0.12)',
      title: t('help.step1Title'),
      desc: t('help.step1Desc'),
    },
    {
      icon: 'sparkles-sharp' as const,
      color: '#F59E0B',
      bg: 'rgba(245, 158, 11, 0.12)',
      title: t('help.step2Title'),
      desc: t('help.step2Desc'),
    },
    {
      icon: 'document-text-sharp' as const,
      color: '#8B5CF6',
      bg: 'rgba(139, 92, 246, 0.12)',
      title: t('help.step3Title'),
      desc: t('help.step3Desc'),
    },
    {
      icon: 'paper-plane-sharp' as const,
      color: '#10B981',
      bg: 'rgba(16, 185, 129, 0.12)',
      title: t('help.step4Title'),
      desc: t('help.step4Desc'),
    },
  ];

  const navGuides = [
    {
      icon: 'home-sharp' as const,
      color: '#3B82F6',
      title: 'Home Tab',
      desc: t('help.navHome'),
      path: '/(tabs)/home',
    },
    {
      icon: 'camera-sharp' as const,
      color: '#10B981',
      title: 'Report Tab',
      desc: t('help.navReport'),
      path: '/(tabs)/report',
    },
    {
      icon: 'list-sharp' as const,
      color: '#F59E0B',
      title: 'Complaints Tab',
      desc: t('help.navComplaints'),
      path: '/(tabs)/complaints',
    },
    {
      icon: 'map-sharp' as const,
      color: '#8B5CF6',
      title: 'Map Tab',
      desc: t('help.navMap'),
      path: '/(tabs)/map',
    },
    {
      icon: 'person-sharp' as const,
      color: '#EC4899',
      title: 'Profile Tab',
      desc: t('help.navProfile'),
      path: '/(tabs)/profile',
    },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      
      {/* Header bar with Back button */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/home'))}
          style={({ hovered }: any) => [
            styles.backBtn,
            { backgroundColor: colors.cardBg, borderColor: colors.border },
            hovered && { borderColor: colors.primary, transform: [{ scale: 1.05 }] },
          ]}>
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('help.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Banner Card */}
        <View style={[styles.bannerCard, { backgroundColor: colors.cardBg, borderColor: colors.primary + '30' }]}>
          <View style={[styles.bannerIconCircle, { backgroundColor: colors.primary + '1F' }]}>
            <Ionicons name="book-sharp" size={28} color={colors.primary} />
          </View>
          <View style={{ flex: 1, marginLeft: Spacing.three }}>
            <Text style={[styles.bannerTitle, { color: colors.text }]}>{t('help.title')}</Text>
            <Text style={[styles.bannerSub, { color: colors.textSecondary }]}>{t('help.subTitle')}</Text>
          </View>
        </View>

        {/* Section 1: How to Use GrammApp */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="sparkles" size={20} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('help.howToUse')}</Text>
          </View>

          {useSteps.map((step, idx) => (
            <View
              key={idx}
              style={[styles.stepCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <View style={[styles.stepIconBox, { backgroundColor: step.bg }]}>
                <Ionicons name={step.icon} size={22} color={step.color} />
              </View>
              <View style={{ flex: 1, marginLeft: Spacing.three }}>
                <Text style={[styles.stepTitle, { color: colors.text }]}>{step.title}</Text>
                <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>{step.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Section 2: How to Navigate GrammApp */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="navigate-circle-sharp" size={22} color={colors.secondary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('help.howToNavigate')}</Text>
          </View>

          {navGuides.map((nav, idx) => (
            <Pressable
              key={idx}
              onPress={() => router.push(nav.path as any)}
              style={({ hovered }: any) => [
                styles.navCard,
                { backgroundColor: colors.cardBg, borderColor: colors.border },
                hovered && {
                  borderColor: nav.color,
                  boxShadow: `0 4px 15px ${nav.color}25`,
                  transform: [{ translateY: -2 }],
                },
              ]}>
              <View style={[styles.navIconBox, { backgroundColor: nav.color + '1A' }]}>
                <Ionicons name={nav.icon} size={20} color={nav.color} />
              </View>
              <View style={{ flex: 1, marginLeft: Spacing.three }}>
                <Text style={[styles.navTitle, { color: colors.text }]}>{nav.title}</Text>
                <Text style={[styles.navDesc, { color: colors.textSecondary }]}>{nav.desc}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
            </Pressable>
          ))}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  scrollContent: {
    padding: Spacing.three,
    paddingBottom: Spacing.six,
  },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1.5,
    marginBottom: Spacing.four,
  },
  bannerIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  bannerSub: {
    fontSize: 12,
    marginTop: 2,
  },
  section: {
    marginBottom: Spacing.five,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.three,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: Spacing.two,
    borderWidth: 1,
    marginBottom: Spacing.two,
  },
  stepIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  stepDesc: {
    fontSize: 12.5,
    marginTop: 3,
    lineHeight: 18,
  },
  navCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: Spacing.two,
    borderWidth: 1,
    marginBottom: Spacing.two,
  },
  navIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  navDesc: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
});
