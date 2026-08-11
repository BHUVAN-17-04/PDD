import React, { useState } from 'react';
import { StyleSheet, Text, View, Pressable, SafeAreaView, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../contexts/AppContext';
import { Colors, Spacing } from '../../constants/theme';
import { Button } from '../../components/ui/Button';
import { Ionicons } from '@expo/vector-icons';
import { t } from '../../translations/i18n';

export default function OnboardingScreen() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const { completeOnboarding } = useApp();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const slides = [
    {
      title: t('onboarding.slide1Title'),
      desc: t('onboarding.slide1Desc'),
      icon: 'camera-sharp',
      color: '#4CAF50',
    },
    {
      title: t('onboarding.slide2Title'),
      desc: t('onboarding.slide2Desc'),
      icon: 'analytics-sharp',
      color: '#2196F3',
    },
    {
      title: t('onboarding.slide3Title'),
      desc: t('onboarding.slide3Desc'),
      icon: 'document-text-sharp',
      color: '#FF9800',
    },
  ];

  const handleNext = async () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      await completeOnboarding();
      router.replace('/auth/login');
    }
  };

  const handleSkip = async () => {
    await completeOnboarding();
    router.replace('/auth/login');
  };

  const active = slides[currentSlide];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        {currentSlide < slides.length - 1 ? (
          <Pressable onPress={handleSkip} style={styles.skipButton}>
            <Text style={[styles.skipText, { color: colors.textSecondary }]}>
              {t('common.skip')}
            </Text>
          </Pressable>
        ) : (
          <View style={styles.skipButton} />
        )}
      </View>

      <View style={styles.body}>
        {/* Decorative illustration frame with village themed badge icon */}
        <View style={[styles.illustrationContainer, { backgroundColor: active.color + '15' }]}>
          <View style={[styles.iconCircle, { backgroundColor: active.color }]}>
            <Ionicons name={active.icon as any} size={72} color={colors.white} />
          </View>
          {/* Subtle design rings simulating rural radio/satellite connection */}
          <View style={[styles.ring, { borderColor: active.color + '22', width: 220, height: 220 }]} />
          <View style={[styles.ring, { borderColor: active.color + '11', width: 290, height: 290 }]} />
        </View>

        <Text style={[styles.title, { color: colors.text }]}>{active.title}</Text>
        <Text style={[styles.description, { color: colors.textSecondary }]}>{active.desc}</Text>
      </View>

      <View style={styles.footer}>
        {/* Indicators */}
        <View style={styles.indicators}>
          {slides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                { 
                  backgroundColor: index === currentSlide ? active.color : colors.backgroundElement,
                  width: index === currentSlide ? 24 : 8,
                },
              ]}
            />
          ))}
        </View>

        {/* Action Button */}
        <Button
          title={currentSlide === slides.length - 1 ? t('common.getStarted') : t('common.next')}
          onPress={handleNext}
          size="large"
          style={{ backgroundColor: active.color }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    height: 60,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.four,
  },
  skipButton: {
    padding: Spacing.one,
  },
  skipText: {
    fontSize: 16,
    fontWeight: '700',
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
  },
  illustrationContainer: {
    width: 180,
    height: 180,
    borderRadius: 90,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.five,
    position: 'relative',
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    zIndex: 2,
  },
  ring: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 2,
    zIndex: 1,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: Spacing.three,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    paddingHorizontal: Spacing.two,
  },
  footer: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.five,
    gap: Spacing.four,
    alignItems: 'center',
  },
  indicators: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 20,
    marginBottom: Spacing.two,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
});
