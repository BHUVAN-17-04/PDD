import React from 'react';
import { StyleSheet, Text, View, Pressable, Image, SafeAreaView, ScrollView, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../contexts/AppContext';
import { Colors, Spacing } from '../../constants/theme';
import { Button } from '../../components/ui/Button';
import { Ionicons } from '@expo/vector-icons';
import { t } from '../../translations/i18n';

export default function ProfileScreen() {
  const { profile, logout, language, changeLanguage } = useApp();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const handleEditProfile = () => {
    router.push('/profile-setup');
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/auth/login');
  };

  const languages = [
    { code: 'en', label: 'English', native: 'English' },
    { code: 'te', label: 'Telugu', native: 'తెలుగు' },
    { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
    { code: 'ta', label: 'Tamil', native: 'தமிழ்' }
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* HERO PROFILE CARD */}
        <View style={[styles.profileCard, { backgroundColor: colors.cardBg, borderColor: colors.primary + '30' }]}>
          <View style={styles.avatarContainer}>
            <View style={[styles.avatarFrame, { borderColor: colors.primary, backgroundColor: colors.backgroundElement }]}>
              {profile?.profile_photo_url ? (
                <Image source={{ uri: profile.profile_photo_url }} style={styles.avatarImage} />
              ) : (
                <Ionicons name="person-sharp" size={44} color={colors.primary} />
              )}
            </View>
            <Pressable
              onPress={handleEditProfile}
              style={({ hovered }: any) => [
                styles.avatarEditBadge,
                { backgroundColor: colors.primary },
                hovered && { transform: [{ scale: 1.1 }] },
              ]}>
              <Ionicons name="pencil-sharp" size={14} color={colors.white} />
            </Pressable>
          </View>

          <View style={styles.nameHeaderRow}>
            <Text style={[styles.profileName, { color: colors.text }]}>{profile?.full_name || 'Resident User'}</Text>
            <Ionicons name="checkmark-circle-sharp" size={20} color={colors.primary} />
          </View>

          {profile?.email && (
            <View style={[styles.phoneBadge, { backgroundColor: colors.primary + '15' }]}>
              <Ionicons name="mail-sharp" size={13} color={colors.primary} />
              <Text style={[styles.phoneBadgeText, { color: colors.primary }]}>{profile.email}</Text>
            </View>
          )}
          
          {/* PROMINENT EDIT PROFILE BUTTON */}
          <Pressable
            onPress={handleEditProfile}
            style={({ hovered }: any) => [
              styles.editBtn,
              { backgroundColor: colors.primary },
              hovered && {
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.4,
                shadowRadius: 10,
                transform: [{ translateY: -2 }],
              },
            ]}>
            <Ionicons name="create-sharp" size={18} color={colors.white} />
            <Text style={styles.editBtnText}>{t('common.edit')} Profile</Text>
          </Pressable>
        </View>

        {/* LOCATION & ADDRESS CARD */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="home-sharp" size={18} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('profile.villageAddress')}</Text>
          </View>
          
          <View style={[styles.infoList, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
              <View style={styles.infoRowLeft}>
                <Ionicons name="location-outline" size={18} color={colors.primary} />
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('profile.address')}</Text>
              </View>
              <Text style={[styles.infoValue, { color: colors.text }]}>{profile?.address_line || '—'}</Text>
            </View>

            <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
              <View style={styles.infoRowLeft}>
                <Ionicons name="business-outline" size={18} color="#3B82F6" />
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('profile.village')}</Text>
              </View>
              <Text style={[styles.infoValue, { color: colors.text }]}>{profile?.village || '—'}</Text>
            </View>

            <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
              <View style={styles.infoRowLeft}>
                <Ionicons name="map-outline" size={18} color="#F59E0B" />
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('profile.mandal')}</Text>
              </View>
              <Text style={[styles.infoValue, { color: colors.text }]}>{profile?.mandal || '—'}</Text>
            </View>

            <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
              <View style={styles.infoRowLeft}>
                <Ionicons name="compass-outline" size={18} color="#8B5CF6" />
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('profile.district')}</Text>
              </View>
              <Text style={[styles.infoValue, { color: colors.text }]}>{profile?.district || '—'}</Text>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoRowLeft}>
                <Ionicons name="keypad-outline" size={18} color="#EC4899" />
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('profile.pincode')}</Text>
              </View>
              <Text style={[styles.infoValue, { color: colors.text }]}>{profile?.pincode || '—'}</Text>
            </View>

            <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
              <View style={styles.infoRowLeft}>
                <Ionicons name="mail-outline" size={18} color="#3B82F6" />
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Email</Text>
              </View>
              <Text style={[styles.infoValue, { color: colors.text, fontSize: 12 }]}>{profile?.email || '—'}</Text>
            </View>
          </View>
        </View>

        {/* LANGUAGE SELECTION SETTING */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="language-sharp" size={18} color="#3B82F6" />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('profile.language')}</Text>
          </View>

          <View style={styles.langGrid}>
            {languages.map((l) => {
              const isSelected = language === l.code;
              return (
                <Pressable
                  key={l.code}
                  onPress={() => changeLanguage(l.code)}
                  style={({ hovered }: any) => [
                    styles.langCard,
                    {
                      backgroundColor: isSelected ? colors.primary + '18' : colors.cardBg,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                    hovered && !isSelected && { borderColor: colors.primary + '60' },
                  ]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.langNative, { color: isSelected ? colors.primary : colors.text }]}>
                      {l.native}
                    </Text>
                    <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 1 }}>{l.label}</Text>
                  </View>
                  {isSelected && (
                    <View style={[styles.langCheckCircle, { backgroundColor: colors.primary }]}>
                      <Ionicons name="checkmark-sharp" size={12} color={colors.white} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* GOVERNMENT & OFFICIAL ADMIN PORTAL */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="shield-checkmark-sharp" size={18} color="#1E3A8A" />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Government Officials & Admin Access</Text>
          </View>

          <View style={[styles.infoList, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Pressable
              onPress={() => router.push('/admin/login' as any)}
              style={styles.menuRow}>
              <View style={styles.menuRowLeft}>
                <View style={[styles.menuIconBox, { backgroundColor: '#1E3A8A18' }]}>
                  <Ionicons name="shield-checkmark-sharp" size={18} color="#1E3A8A" />
                </View>
                <View>
                  <Text style={[styles.menuRowLabel, { color: colors.text, fontWeight: '700' }]}>Launch Admin Portal</Text>
                  <Text style={{ fontSize: 11, color: colors.textSecondary }}>District Officers & Sarpanch Command Center</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* SUPPORT & HELP OPTIONS */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="settings-sharp" size={18} color="#8B5CF6" />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('profile.settingsSupport')}</Text>
          </View>

          <View style={[styles.infoList, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Pressable
              onPress={() => router.push('/emergency')}
              style={[styles.menuRow, { borderBottomColor: colors.border }]}>
              <View style={styles.menuRowLeft}>
                <View style={[styles.menuIconBox, { backgroundColor: '#EF444415' }]}>
                  <Ionicons name="alert-circle-sharp" size={18} color="#EF4444" />
                </View>
                <Text style={[styles.menuRowLabel, { color: colors.text }]}>{t('emergency.title')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
            </Pressable>

            <Pressable
              onPress={() => router.push('/help')}
              style={styles.menuRow}>
              <View style={styles.menuRowLeft}>
                <View style={[styles.menuIconBox, { backgroundColor: '#3B82F615' }]}>
                  <Ionicons name="book-sharp" size={18} color="#3B82F6" />
                </View>
                <Text style={[styles.menuRowLabel, { color: colors.text }]}>{t('profile.helpInstructions')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* LOG OUT BUTTON */}
        <Button
          title={t('profile.signOut')}
          onPress={handleLogout}
          variant="danger"
          icon={<Ionicons name="log-out-sharp" size={18} color={colors.white} />}
          style={{ marginTop: Spacing.five, marginBottom: Spacing.six }}
        />

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.six,
  },
  profileCard: {
    alignItems: 'center',
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.four,
    borderRadius: Spacing.three,
    borderWidth: 1.5,
    marginBottom: Spacing.four,
    elevation: 3,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: Spacing.two,
  },
  avatarFrame: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  nameHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  profileName: {
    fontSize: 22,
    fontWeight: '900',
  },
  phoneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: 4,
    borderRadius: 14,
    gap: 6,
    marginBottom: Spacing.three,
  },
  phoneBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: Spacing.four,
    borderRadius: 20,
    gap: 8,
    width: '100%',
    maxWidth: 220,
  },
  editBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  section: {
    marginTop: Spacing.three,
    marginBottom: Spacing.two,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.two,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  infoList: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.three,
    borderBottomWidth: 1,
  },
  infoRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  langGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  langCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.two,
    borderWidth: 1.5,
    width: '48%',
  },
  langNative: {
    fontSize: 15,
    fontWeight: '800',
  },
  langCheckCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: Spacing.three,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  menuRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  menuIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuRowLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
});
