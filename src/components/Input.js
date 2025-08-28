import React, { useState } from 'react';
import { View, TextInput, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

const Input = ({
  label,
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType = 'default',
  error,
  style,
  ...props
}) => {
  const { colors, typography, spacing, borderRadius } = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  const inputStyles = [
    styles.input,
    {
      backgroundColor: colors.background.card,
      borderColor: error ? colors.status.error : 
                   isFocused ? colors.primary.main : colors.border.light,
      borderWidth: 1,
      borderRadius: borderRadius.lg,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      fontSize: typography.fontSize.base,
      color: colors.text.primary,
    },
    isFocused && {
      shadowColor: colors.primary.main,
      shadowOpacity: 0.2,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 0 },
      elevation: 3,
    },
    style
  ];

  return (
    <View style={[styles.container, { marginBottom: spacing.md }]}>
      {label && (
        <Text style={[
          styles.label,
          {
            fontSize: typography.fontSize.sm,
            fontWeight: typography.fontWeight.medium,
            color: colors.text.primary,
            marginBottom: spacing.sm,
          }
        ]}>
          {label}
        </Text>
      )}
      <TextInput
        style={inputStyles}
        placeholder={placeholder}
        placeholderTextColor={colors.text.disabled}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        {...props}
      />
      {error && (
        <Text style={[
          styles.error,
          {
            fontSize: typography.fontSize.xs,
            color: colors.status.error,
            marginTop: spacing.xs,
          }
        ]}>
          {error}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  input: {
    minHeight: 48,
  },
  label: {},
  error: {},
});

export default Input; 