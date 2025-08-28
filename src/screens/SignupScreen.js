import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Input from '../components/Input';
import CountryPicker from '../components/CountryPicker';

const SignupScreen = ({ navigation }) => {
  const { colors, typography, spacing } = useTheme();
  const { signUp, loading } = useAuth();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    businessName: '',
    phoneNumber: '',
    address: '',
    vatNumber: '',
    country: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});

  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }
    
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }
    
    if (!formData.businessName.trim()) {
      newErrors.businessName = 'Business name is required';
    }
    
    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = 'Phone number is required';
    }
    
    if (!formData.country.trim()) {
      newErrors.country = 'Country is required';
    }
    
    if (!formData.password.trim()) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }
    
    if (!formData.confirmPassword.trim()) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignup = async () => {
    if (validateForm()) {
      const { data, error } = await signUp(formData.email, formData.password, {
        firstName: formData.firstName,
        lastName: formData.lastName,
        businessName: formData.businessName,
        phoneNumber: formData.phoneNumber,
        address: formData.address,
        vatNumber: formData.vatNumber,
        country: formData.country,
      });
      
      if (error) {
        Alert.alert('Signup Error', error.message);
      } else {
        Alert.alert(
          'Account Created!', 
          'Please check your email to verify your account before signing in.',
          [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
        );
      }
    }
  };

  const handleLoginNavigation = () => {
    navigation.navigate('Login');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <KeyboardAvoidingView 
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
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
              Create Account
            </Text>
            <Text style={[
              styles.subtitle,
              {
                fontSize: typography.fontSize.base,
                color: colors.text.secondary,
              }
            ]}>
              Set up your business management account
            </Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <View style={styles.row}>
              <View style={styles.halfWidth}>
                <Input
                  label="First Name"
                  placeholder="Enter first name"
                  value={formData.firstName}
                  onChangeText={(value) => updateFormData('firstName', value)}
                  error={errors.firstName}
                />
              </View>
              <View style={[styles.halfWidth, { marginLeft: spacing.sm }]}>
                <Input
                  label="Last Name"
                  placeholder="Enter last name"
                  value={formData.lastName}
                  onChangeText={(value) => updateFormData('lastName', value)}
                  error={errors.lastName}
                />
              </View>
            </View>

            <Input
              label="Email Address"
              placeholder="Enter your business email"
              value={formData.email}
              onChangeText={(value) => updateFormData('email', value)}
              keyboardType="email-address"
              autoCapitalize="none"
              error={errors.email}
            />

            <Input
              label="Business Name"
              placeholder="Enter your business name"
              value={formData.businessName}
              onChangeText={(value) => updateFormData('businessName', value)}
              error={errors.businessName}
            />

            <Input
              label="Phone Number"
              placeholder="Enter your phone number"
              value={formData.phoneNumber}
              onChangeText={(value) => updateFormData('phoneNumber', value)}
              keyboardType="phone-pad"
              error={errors.phoneNumber}
            />

            <Input
              label="Business Address"
              placeholder="Enter your business address"
              value={formData.address}
              onChangeText={(value) => updateFormData('address', value)}
              multiline
              numberOfLines={3}
              error={errors.address}
            />

            <Input
              label="VAT Registration Number (Optional)"
              placeholder="Enter your VAT registration number"
              value={formData.vatNumber}
              onChangeText={(value) => updateFormData('vatNumber', value)}
              error={errors.vatNumber}
            />

            <CountryPicker
              label="Country"
              value={formData.country}
              onSelect={(country) => updateFormData('country', country)}
              placeholder="Select your country"
              error={errors.country}
            />

            <Input
              label="Password"
              placeholder="Create a password"
              value={formData.password}
              onChangeText={(value) => updateFormData('password', value)}
              secureTextEntry
              error={errors.password}
            />

            <Input
              label="Confirm Password"
              placeholder="Confirm your password"
              value={formData.confirmPassword}
              onChangeText={(value) => updateFormData('confirmPassword', value)}
              secureTextEntry
              error={errors.confirmPassword}
            />

            <Button
              title={loading ? "Creating Account..." : "Create Account"}
              onPress={handleSignup}
              disabled={loading}
              size="large"
              style={[styles.signupButton, { marginTop: spacing.lg }]}
            />
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={[
              styles.loginPrompt,
              {
                fontSize: typography.fontSize.base,
                color: colors.text.secondary,
              }
            ]}>
              Already have an account?{' '}
              <TouchableOpacity onPress={handleLoginNavigation}>
                <Text style={[
                  styles.loginLink,
                  {
                    fontSize: typography.fontSize.base,
                    color: colors.primary.main,
                    fontWeight: typography.fontWeight.semibold,
                  }
                ]}>
                  Sign In
                </Text>
              </TouchableOpacity>
            </Text>
          </View>
        </ScrollView>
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
  },
  header: {
    paddingTop: 40,
    paddingBottom: 32,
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
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  halfWidth: {
    flex: 1,
  },
  signupButton: {
    width: '100%',
  },
  footer: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  loginPrompt: {},
  loginLink: {},
});

export default SignupScreen; 