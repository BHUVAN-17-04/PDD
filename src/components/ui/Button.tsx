import React from 'react';
import { Pressable, StyleSheet, Text, ActivityIndicator, ViewStyle, TextStyle, useColorScheme } from 'react-native';
import { Colors, Spacing } from '../../constants/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'outline';
  size?: 'normal' | 'large';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'normal',
  disabled = false,
  loading = false,
  style,
  textStyle,
  icon,
}) => {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const getButtonStyle = () => {
    const baseStyle: any[] = [styles.button];
    
    if (size === 'large') {
      baseStyle.push(styles.buttonLarge);
    } else {
      baseStyle.push(styles.buttonNormal);
    }

    if (variant === 'primary') {
      baseStyle.push({
        backgroundColor: colors.primary,
        boxShadow: '0 4px 16px rgba(16, 185, 129, 0.35)',
      });
    } else if (variant === 'secondary' || variant === 'outline') {
      baseStyle.push({
        backgroundColor: colors.cardBg,
        borderWidth: 1.5,
        borderColor: colors.primary,
        boxShadow: '0 4px 16px rgba(14, 165, 233, 0.25)',
      });
    } else if (variant === 'danger') {
      baseStyle.push({
        backgroundColor: colors.critical,
        boxShadow: '0 4px 16px rgba(239, 68, 68, 0.35)',
      });
    } else if (variant === 'success') {
      baseStyle.push({
        backgroundColor: colors.low,
        boxShadow: '0 4px 16px rgba(34, 197, 94, 0.35)',
      });
    }

    if (disabled || loading) {
      baseStyle.push(styles.disabled);
    }

    return baseStyle;
  };

  const getTextStyle = () => {
    const baseText: any[] = [styles.text];
    
    if (size === 'large') {
      baseText.push(styles.textLarge);
    } else {
      baseText.push(styles.textNormal);
    }

    if (variant === 'primary' || variant === 'danger' || variant === 'success') {
      baseText.push({ color: colors.white });
    } else if (variant === 'secondary' || variant === 'outline') {
      baseText.push({ color: colors.text });
    }

    return baseText;
  };

  return (
    <Pressable
      onPress={disabled || loading ? undefined : onPress}
      style={({ pressed, hovered }: any) => [
        getButtonStyle(),
        hovered && !disabled && !loading && {
          boxShadow: variant === 'danger'
            ? '0 0 30px rgba(239, 68, 68, 0.95), 0 0 15px rgba(239, 68, 68, 0.6)'
            : variant === 'secondary'
            ? '0 0 28px rgba(14, 165, 233, 0.9), 0 0 14px rgba(14, 165, 233, 0.55)'
            : '0 0 32px rgba(16, 185, 129, 0.95), 0 0 16px rgba(16, 185, 129, 0.6)',
          transform: [{ translateY: -4 }, { scale: 1.03 }],
        },
        pressed && !disabled && !loading && styles.pressed,
        style,
      ] as any}>
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' ? colors.text : colors.white} size="small" />
      ) : (
        <>
          {icon}
          <Text style={[getTextStyle(), icon ? { marginLeft: Spacing.two } : {}, textStyle]}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: Spacing.three,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'stretch',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  buttonNormal: {
    height: 48,
    paddingHorizontal: Spacing.four,
  },
  buttonLarge: {
    height: 56,
    paddingHorizontal: Spacing.five,
  },
  text: {
    fontWeight: '700',
    textAlign: 'center',
  },
  textNormal: {
    fontSize: 16,
  },
  textLarge: {
    fontSize: 18,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.5,
    elevation: 0,
  },
});
