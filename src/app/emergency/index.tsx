import React, { useState } from 'react';
import { StyleSheet, Text, View, Pressable, ScrollView, SafeAreaView, Linking, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { t } from '../../translations/i18n';

type Category = 'all' | 'electrical' | 'fire' | 'flood' | 'security' | 'rescue';

const CATEGORIES: { key: Category; label: string; icon: string; color: string; glow: string }[] = [
  { key: 'all',        label: 'All',        icon: 'grid-sharp',         color: '#8B5CF6', glow: 'rgba(139,92,246,0.5)'  },
  { key: 'electrical', label: 'Electrical', icon: 'flash-sharp',        color: '#F59E0B', glow: 'rgba(245,158,11,0.5)'  },
  { key: 'fire',       label: 'Fire',       icon: 'flame-sharp',        color: '#EF4444', glow: 'rgba(239,68,68,0.5)'   },
  { key: 'flood',      label: 'Flood',      icon: 'water-sharp',        color: '#0EA5E9', glow: 'rgba(14,165,233,0.5)'  },
  { key: 'security',   label: 'Security',   icon: 'shield-sharp',       color: '#10B981', glow: 'rgba(16,185,129,0.5)'  },
  { key: 'rescue',     label: 'Rescue',     icon: 'medkit-sharp',       color: '#EC4899', glow: 'rgba(236,72,153,0.5)'  },
];

const EMERGENCIES = [
  {
    key: 'electrical',
    category: 'electrical' as Category,
    title: 'Live Wire / Electrical Shock',
    icon: 'flash-sharp',
    number: '1912',
    department: 'Electricity Board Emergency',
    color: '#F59E0B',
    desc: 'Do not touch or approach within 10 meters of fallen power lines.',
  },
  {
    key: 'fire',
    category: 'fire' as Category,
    title: 'Fire Outbreak',
    icon: 'flame-sharp',
    number: '101',
    department: 'Fire & Rescue Services',
    color: '#EF4444',
    desc: 'Report smoke outbreaks or chemical fires immediately.',
  },
  {
    key: 'flood',
    category: 'flood' as Category,
    title: 'Major Flooding',
    icon: 'water-sharp',
    number: '1070',
    department: 'Disaster Management Board',
    color: '#0EA5E9',
    desc: 'Alert officials regarding flash floods or overflowing village reservoirs.',
  },
  {
    key: 'blockage',
    category: 'security' as Category,
    title: 'Road Blockage / Accident',
    icon: 'warning-sharp',
    number: '100',
    department: 'Local Police Division',
    color: '#10B981',
    desc: 'Major tree falls or accidents blocking vehicle passage.',
  },
  {
    key: 'collapsed',
    category: 'rescue' as Category,
    title: 'Collapsed Structure',
    icon: 'alert-circle-sharp',
    number: '108',
    department: 'Ambulance & Structural Rescue',
    color: '#EC4899',
    desc: 'Fallen mud walls, buildings, or bridges trapping occupants.',
  },
];

export default function EmergencyScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const [activeCategory, setActiveCategory] = useState<Category>('all');

  const handleCall = (num: string) => {
    Linking.openURL(`tel:${num}`).catch(() => {
      alert(`Calling ${num} is not supported on this platform.`);
    });
  };

  const filtered = activeCategory === 'all'
    ? EMERGENCIES
    : EMERGENCIES.filter(e => e.category === activeCategory);

  const activeCat = CATEGORIES.find(c => c.key === activeCategory)!;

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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Emergency Contacts</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Warning Badge */}
        <View style={[styles.warnBox, { backgroundColor: colors.critical + '1A', borderColor: colors.critical + '30' }]}>
          <Ionicons name="warning-sharp" size={26} color={colors.critical} />
          <Text style={[styles.warnText, { color: colors.text }]}>
            {t('emergency.warnText')}
          </Text>
        </View>

        {/* Category Filter Tabs */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Filter by Category</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
          style={{ marginBottom: Spacing.four }}>
          {CATEGORIES.map(cat => {
            const isActive = activeCategory === cat.key;
            return (
              <Pressable
                key={cat.key}
                onPress={() => setActiveCategory(cat.key)}
                style={({ hovered }: any) => [
                  styles.categoryTab,
                  isActive
                    ? { backgroundColor: cat.color, borderColor: cat.color }
                    : { backgroundColor: colors.cardBg, borderColor: colors.border },
                  !isActive && hovered && {
                    borderColor: cat.color,
                    transform: [{ translateY: -2 }],
                  },
                ]}>
                <Ionicons
                  name={cat.icon as any}
                  size={14}
                  color={isActive ? '#fff' : cat.color}
                />
                <Text style={[
                  styles.categoryTabText,
                  { color: isActive ? '#fff' : colors.text },
                ]}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Section heading */}
        <View style={styles.sectionHeadRow}>
          <View style={[styles.sectionHeadDot, { backgroundColor: activeCat.color }]} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {activeCategory === 'all' ? 'All Emergency Numbers' : `${activeCat.label} Emergencies`}
          </Text>
          <Text style={[styles.countBadge, { backgroundColor: activeCat.color + '20', color: activeCat.color }]}>
            {filtered.length}
          </Text>
        </View>

        {/* Emergency Cards */}
        <View style={styles.list}>
          {filtered.map(e => (
            <View
              key={e.key}
              style={[styles.card, {
                backgroundColor: colors.cardBg,
                borderColor: colors.border,
                borderLeftColor: e.color,
                borderLeftWidth: 4,
              }]}>
              <View style={styles.cardHeader}>
                <View style={[styles.iconCircle, { backgroundColor: e.color + '18' }]}>
                  <Ionicons name={e.icon as any} size={22} color={e.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>{e.title}</Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 1 }}>{e.department}</Text>
                </View>
                <View style={[styles.numberBadge, { backgroundColor: e.color + '15', borderColor: e.color + '40' }]}>
                  <Text style={[styles.numberText, { color: e.color }]}>{e.number}</Text>
                </View>
              </View>

              <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>{e.desc}</Text>

              <Pressable
                onPress={() => handleCall(e.number)}
                style={({ hovered }: any) => [
                  styles.callBtn,
                  { backgroundColor: e.color },
                  hovered && {
                    transform: [{ translateY: -2 }],
                  },
                ]}>
                <Ionicons name="call" size={16} color="#fff" />
                <Text style={styles.callBtnText}>Call {e.number}</Text>
              </Pressable>
            </View>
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
    paddingTop: Spacing.four,
    paddingBottom: Spacing.six,
  },
  warnBox: {
    flexDirection: 'row',
    padding: Spacing.three,
    borderRadius: Spacing.two,
    borderWidth: 1,
    gap: Spacing.two,
    marginBottom: Spacing.four,
    alignItems: 'flex-start',
  },
  warnText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing.two,
  },
  tabsRow: {
    gap: Spacing.two,
    paddingVertical: 2,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
    gap: 6,
  },
  categoryTabText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  sectionHeadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    flex: 1,
  },
  countBadge: {
    fontSize: 12,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  list: {
    gap: Spacing.three,
  },
  card: {
    borderRadius: Spacing.three,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  numberBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  numberText: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  cardDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 2,
  },
  callBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 14,
  },
});
