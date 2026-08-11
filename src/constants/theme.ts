/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1B2E1E', // Dark green-gray text
    background: '#F8FAF7', // Soft off-white green tinted background
    backgroundElement: '#EAEFE9', // Light green-gray elements
    backgroundSelected: '#D2DFD0', // Selected state background
    textSecondary: '#5A6E5D', // Muted secondary text
    primary: '#2E7D32', // Rich leaf green
    primaryDark: '#1B5E20', // Darker forest green
    secondary: '#1565C0', // Clean water blue
    accent: '#8D6E63', // Warm earth brown
    cardBg: '#FFFFFF', // Clean card color
    border: '#E0E6DF', // Clean border
    // Severity and status colors
    low: '#4CAF50',
    medium: '#2196F3',
    high: '#FF9800',
    critical: '#F44336',
    white: '#FFFFFF',
    shadow: 'rgba(27, 46, 30, 0.08)'
  },
  dark: {
    text: '#F1F5F0',
    background: '#121C14', // Very dark forest background
    backgroundElement: '#1D2A20',
    backgroundSelected: '#2A3D2F',
    textSecondary: '#9CB0A0',
    primary: '#81C784', // Soft mint green
    primaryDark: '#4CAF50',
    secondary: '#64B5F6',
    accent: '#A1887F',
    cardBg: '#1B271E',
    border: '#2C3A2F',
    low: '#81C784',
    medium: '#64B5F6',
    high: '#FFB74D',
    critical: '#E57373',
    white: '#FFFFFF',
    shadow: 'rgba(0, 0, 0, 0.25)'
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
export type ColorScheme = typeof Colors.light | typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Typography = {
  fontSizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
  },
} as const;

export const Radius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
