import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { launchImageLibraryAsync, MediaTypeOptions, requestMediaLibraryPermissionsAsync } from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { useTheme } from '../context/ThemeContext';
import { profileService } from '../services/dataServices';
import Input from './Input';
import Button from './Button';
import CountryPicker from './CountryPicker';

const EditProfileModal = ({ 
  visible, 
  onClose, 
  onProfileSaved, 
  currentProfile = null
}) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    business_name: '',
    phone_number: '',
    address: '',
    vat_number: '',
    country: '',
    avatar_url: '',
    company_logo_url: '',
  });
  const [errors, setErrors] = useState({});
  const [profileImage, setProfileImage] = useState(null);
  const [companyLogo, setCompanyLogo] = useState(null);

  useEffect(() => {
    if (visible && currentProfile) {
      setFormData({
        first_name: currentProfile.first_name || '',
        last_name: currentProfile.last_name || '',
        email: currentProfile.email || '',
        business_name: currentProfile.business_name || '',
        phone_number: currentProfile.phone_number || '',
        address: currentProfile.address || '',
        vat_number: currentProfile.vat_number || '',
        country: currentProfile.country || '',
        avatar_url: currentProfile.avatar_url || '',
        company_logo_url: currentProfile.company_logo_url || '',
      });
      setProfileImage(currentProfile.avatar_url || null);
      setCompanyLogo(currentProfile.company_logo_url || null);
    }
  }, [visible, currentProfile]);

  const requestPermissions = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Sorry, we need camera roll permissions to upload images.'
        );
        return false;
      }
    }
    return true;
  };

  const pickImage = async (type) => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const result = await launchImageLibraryAsync({
        allowsEditing: true,
        aspect: type === 'profile' ? [1, 1] : [16, 9],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        
        if (type === 'profile') {
          setProfileImage(asset.uri);
          updateFormData('avatar_url', asset.uri);
        } else {
          setCompanyLogo(asset.uri);
          updateFormData('company_logo_url', asset.uri);
        }
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const removeImage = (type) => {
    if (type === 'profile') {
      setProfileImage(null);
      updateFormData('avatar_url', '');
    } else {
      setCompanyLogo(null);
      updateFormData('company_logo_url', '');
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.first_name.trim()) {
      newErrors.first_name = 'First name is required';
    }

    if (!formData.last_name.trim()) {
      newErrors.last_name = 'Last name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.business_name.trim()) {
      newErrors.business_name = 'Business name is required';
    }

    if (!formData.phone_number.trim()) {
      newErrors.phone_number = 'Phone number is required';
    }

    if (!formData.country.trim()) {
      newErrors.country = 'Country is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);

      const profileData = {
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        email: formData.email.trim(),
        business_name: formData.business_name.trim(),
        phone_number: formData.phone_number.trim(),
        address: formData.address.trim() || null,
        vat_number: formData.vat_number.trim() || null,
        country: formData.country.trim(),
        avatar_url: formData.avatar_url || null,
        company_logo_url: formData.company_logo_url || null,
      };

      const result = await profileService.update(profileData);

      if (result.error) {
        Alert.alert('Error', 'Failed to update profile');
        return;
      }

      Alert.alert(
        'Success',
        'Profile updated successfully!',
        [{ text: 'OK', onPress: () => {
          onProfileSaved();
          onClose();
        }}]
      );
    } catch (error) {
      console.error('Error saving profile:', error);
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const renderImageUpload = (type, image, label) => (
    <View style={styles.imageSection}>
      <Text style={[styles.imageLabel, { color: colors.text.primary }]}>
        {label}
      </Text>
      
      {image ? (
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: image }}
            style={[
              styles.uploadedImage,
              {
                borderRadius: type === 'profile' ? 60 : borderRadius.lg,
                width: type === 'profile' ? 120 : 200,
                height: type === 'profile' ? 120 : 100,
              }
            ]}
            resizeMode="cover"
          />
          <TouchableOpacity
            style={[
              styles.removeImageButton,
              {
                backgroundColor: colors.status.error,
                borderRadius: borderRadius.full,
              }
            ]}
            onPress={() => removeImage(type)}
          >
            <Ionicons name="close" size={16} color="white" />
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          style={[
            styles.imagePlaceholder,
            {
              backgroundColor: colors.background.secondary,
              borderColor: colors.border.light,
              borderRadius: type === 'profile' ? 60 : borderRadius.lg,
              width: type === 'profile' ? 120 : 200,
              height: type === 'profile' ? 120 : 100,
            }
          ]}
          onPress={() => pickImage(type)}
        >
          <Ionicons 
            name={type === 'profile' ? 'person-add' : 'business'} 
            size={32} 
            color={colors.text.disabled} 
          />
          <Text style={[
            styles.placeholderText,
            {
              color: colors.text.disabled,
              fontSize: typography.fontSize.sm,
              marginTop: spacing.xs,
            }
          ]}>
            Tap to upload
          </Text>
        </TouchableOpacity>
      )}
      
      {image && (
        <TouchableOpacity
          style={[
            styles.changeImageButton,
            {
              backgroundColor: colors.primary.main,
              borderRadius: borderRadius.md,
              marginTop: spacing.sm,
            }
          ]}
          onPress={() => pickImage(type)}
        >
          <Text style={[
            styles.changeImageText,
            {
              color: 'white',
              fontSize: typography.fontSize.sm,
              fontWeight: typography.fontWeight.medium,
            }
          ]}>
            Change {type === 'profile' ? 'Photo' : 'Logo'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView
        style={[
          styles.container,
          { backgroundColor: colors.background.primary },
        ]}
      >
        {/* Header */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: colors.background.primary,
              borderBottomColor: colors.border.light,
            },
          ]}
        >
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleClose}
          >
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <Text
            style={[
              styles.title,
              {
                fontSize: typography.fontSize.xl,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text.primary,
              },
            ]}
          >
            Edit Profile
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={[styles.form, { paddingHorizontal: spacing.lg, paddingTop: spacing.lg }]}>
            
            {/* Profile Picture */}
            {renderImageUpload('profile', profileImage, 'Profile Picture')}

            {/* Company Logo */}
            {renderImageUpload('logo', companyLogo, 'Company Logo')}

            {/* Personal Information */}
            <Text style={[
              styles.sectionTitle,
              {
                fontSize: typography.fontSize.lg,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text.primary,
                marginTop: spacing.xl,
                marginBottom: spacing.md,
              }
            ]}>
              Personal Information
            </Text>

            <View style={styles.row}>
              <View style={styles.halfWidth}>
                <Input
                  label="First Name"
                  placeholder="Enter first name"
                  value={formData.first_name}
                  onChangeText={(value) => updateFormData('first_name', value)}
                  error={errors.first_name}
                />
              </View>
              <View style={[styles.halfWidth, { marginLeft: spacing.sm }]}>
                <Input
                  label="Last Name"
                  placeholder="Enter last name"
                  value={formData.last_name}
                  onChangeText={(value) => updateFormData('last_name', value)}
                  error={errors.last_name}
                />
              </View>
            </View>

            <Input
              label="Email Address"
              placeholder="Enter email address"
              value={formData.email}
              onChangeText={(value) => updateFormData('email', value)}
              keyboardType="email-address"
              autoCapitalize="none"
              error={errors.email}
            />

            {/* Business Information */}
            <Text style={[
              styles.sectionTitle,
              {
                fontSize: typography.fontSize.lg,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text.primary,
                marginTop: spacing.xl,
                marginBottom: spacing.md,
              }
            ]}>
              Business Information
            </Text>

            <Input
              label="Business Name"
              placeholder="Enter business name"
              value={formData.business_name}
              onChangeText={(value) => updateFormData('business_name', value)}
              error={errors.business_name}
            />

            <Input
              label="Phone Number"
              placeholder="Enter phone number"
              value={formData.phone_number}
              onChangeText={(value) => updateFormData('phone_number', value)}
              keyboardType="phone-pad"
              error={errors.phone_number}
            />

            <Input
              label="Business Address"
              placeholder="Enter business address"
              value={formData.address}
              onChangeText={(value) => updateFormData('address', value)}
              multiline
              numberOfLines={3}
              error={errors.address}
            />

            <Input
              label="VAT Registration Number (Optional)"
              placeholder="Enter VAT registration number"
              value={formData.vat_number}
              onChangeText={(value) => updateFormData('vat_number', value)}
              error={errors.vat_number}
            />

            <CountryPicker
              label="Country"
              value={formData.country}
              onSelect={(country) => updateFormData('country', country)}
              placeholder="Select your country"
              error={errors.country}
            />
          </View>
        </ScrollView>

        {/* Footer */}
        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.background.primary,
              borderTopColor: colors.border.light,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.lg,
            },
          ]}
        >
          <Button
            title="Save Changes"
            onPress={handleSave}
            loading={loading}
            style={{ flex: 1 }}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
  },
  form: {
    paddingBottom: 40,
  },
  row: {
    flexDirection: 'row',
  },
  halfWidth: {
    flex: 1,
  },
  sectionTitle: {
    marginBottom: 16,
  },
  imageSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  imageLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  imageContainer: {
    position: 'relative',
  },
  uploadedImage: {
    borderWidth: 2,
    borderColor: '#e0e0e0',
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholder: {
    borderWidth: 2,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    textAlign: 'center',
  },
  changeImageButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  changeImageText: {
    textAlign: 'center',
  },
  footer: {
    borderTopWidth: 1,
  },
});

export default EditProfileModal; 