import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

const Button = ({ 
  title, 
  onPress, 
  variant = 'primary', 
  size = 'medium',
  disabled = false,
  style,
  textStyle 
}) => {
  const { colors, typography, spacing, borderRadius } = useTheme();

  const buttonStyles = [
    styles.base,
    {
      backgroundColor: variant === 'primary' ? colors.primary.main : 'transparent',
      borderColor: colors.primary.main,
      borderWidth: variant === 'secondary' ? 1 : 0,
      borderRadius: borderRadius.lg,
      paddingHorizontal: size === 'large' ? spacing.xl : spacing.lg,
      paddingVertical: size === 'large' ? spacing.md : spacing.sm,
      opacity: disabled ? 0.6 : 1,
    },
    style
  ];

  const textStyles = [
    {
      fontSize: typography.fontSize.base,
      fontWeight: typography.fontWeight.semibold,
      color: variant === 'primary' ? colors.text.inverse : colors.primary.main,
    },
    textStyle
  ];

  return (
    <TouchableOpacity
      style={buttonStyles}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
    >
      <Text style={textStyles}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
});

export default Button; 