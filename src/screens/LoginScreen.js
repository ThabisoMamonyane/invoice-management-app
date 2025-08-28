import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Input from '../components/Input';

const LoginScreen = ({ navigation }) => {
  const { colors, typography, spacing } = useTheme();
  const { signIn, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};
    
    if (!email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Please enter a valid email';
    }
    
    if (!password.trim()) {
      newErrors.password = 'Password is required';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (validateForm()) {
      const { data, error } = await signIn(email, password);
      
      if (error) {
        Alert.alert('Login Error', error.message);
      } else {
        navigation.navigate('Main');
      }
    }
  };

  const handleSignupNavigation = () => {
    navigation.navigate('Signup');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <KeyboardAvoidingView 
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[
            styles.title,
            {
              fontSize: typography.textStyles.header.fontSize,
              fontWeight: typography.textStyles.header.fontWeight,
              color: colors.text.primary,
              marginBottom: spacing.sm,
            }
          ]}>
            Welcome Back
          </Text>
          <Text style={[
            styles.subtitle,
            {
              fontSize: typography.fontSize.base,
              color: colors.text.secondary,
            }
          ]}>
            Sign in to continue to your business dashboard
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Input
            label="Email Address"
            placeholder="Enter your email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
          />
          
          <Input
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            error={errors.password}
          />

          <TouchableOpacity style={styles.forgotPassword}>
            <Text style={[
              styles.forgotPasswordText,
              {
                fontSize: typography.fontSize.sm,
                color: colors.primary.main,
              }
            ]}>
              Forgot Password?
            </Text>
          </TouchableOpacity>

          <Button
            title={loading ? "Signing In..." : "Sign In"}
            onPress={handleLogin}
            disabled={loading}
            size="large"
            style={[styles.loginButton, { marginTop: spacing.lg }]}
          />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[
            styles.signupPrompt,
            {
              fontSize: typography.fontSize.base,
              color: colors.text.secondary,
            }
          ]}>
            Don't have an account?{' '}
            <TouchableOpacity onPress={handleSignupNavigation}>
              <Text style={[
                styles.signupLink,
                {
                  fontSize: typography.fontSize.base,
                  color: colors.primary.main,
                  fontWeight: typography.fontWeight.semibold,
                }
              ]}>
                Sign Up
              </Text>
            </TouchableOpacity>
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  header: {
    paddingTop: 60,
    paddingBottom: 40,
    alignItems: 'center',
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
  },
  form: {
    flex: 1,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginTop: 8,
  },
  forgotPasswordText: {},
  loginButton: {
    width: '100%',
  },
  footer: {
    paddingBottom: 40,
    alignItems: 'center',
  },
  signupPrompt: {},
  signupLink: {},
});

export default LoginScreen; 