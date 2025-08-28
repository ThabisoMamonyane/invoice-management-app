import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Alert, Modal, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { profileService } from '../services/dataServices';
import CurrencyPicker from '../components/CurrencyPicker';
import EditProfileModal from '../components/EditProfileModal';
import InvoiceTemplateModal from '../components/InvoiceTemplateModal';

const ProfileScreen = ({ navigation }) => {
  const { colors, typography, spacing, borderRadius, shadows, isDark, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const { currency, updateCurrency, getCurrentCurrency } = useCurrency();
  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    businessName: '',
    phoneNumber: '',
    address: '',
    vatNumber: '',
    country: '',
  });
  const [loading, setLoading] = useState(true);
  const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showInvoiceTemplate, setShowInvoiceTemplate] = useState(false);
  const [fullProfile, setFullProfile] = useState(null);
  const [invoiceTemplate, setInvoiceTemplate] = useState(null);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const { data, error } = await profileService.get();
      if (data) {
        setFullProfile(data);
        setProfileData({
          firstName: data.first_name || '',
          lastName: data.last_name || '',
          email: data.email || user?.email || '',
          businessName: data.business_name || '',
          phoneNumber: data.phone_number || '',
          address: data.address || '',
          vatNumber: data.vat_number || '',
          country: data.country || '',
        });
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSaved = () => {
    loadProfile();
  };

  const handleTemplateSaved = (templateData) => {
    setInvoiceTemplate(templateData);
  };

  const menuItems = [
    {
      id: 1,
      title: 'Business Information',
      icon: 'business-outline',
      onPress: () => setShowEditProfile(true),
    },
    {
      id: 2,
      title: 'Invoice Templates',
      icon: 'document-text-outline',
      onPress: () => setShowInvoiceTemplate(true),
    },
    {
      id: 3,
      title: 'Account Settings',
      icon: 'settings-outline',
      onPress: () => Alert.alert('Coming Soon', 'Account settings will be available soon.'),
    },
    {
      id: 4,
      title: 'Dark Mode',
      icon: isDark ? 'moon' : 'moon-outline',
      onPress: toggleTheme,
      rightComponent: (
        <View style={[
          styles.toggleSwitch,
          {
            backgroundColor: isDark ? colors.primary.main : colors.border.light,
            borderRadius: borderRadius.full,
          }
        ]}>
          <View style={[
            styles.toggleKnob,
            {
              backgroundColor: colors.background.card,
              borderRadius: borderRadius.full,
              transform: [{ translateX: isDark ? 20 : 2 }],
            }
          ]} />
        </View>
      ),
    },
    {
      id: 5,
      title: 'Currency',
      icon: 'card-outline',
      onPress: () => setShowCurrencyPicker(true),
      rightComponent: (
        <Text style={[
          styles.currencyText,
          {
            fontSize: typography.fontSize.sm,
            color: colors.text.secondary,
            fontWeight: typography.fontWeight.medium,
          }
        ]}>
          {getCurrentCurrency()?.code || 'USD'}
        </Text>
      ),
    },
    {
      id: 6,
      title: 'Notifications',
      icon: 'notifications-outline',
      onPress: () => Alert.alert('Coming Soon', 'Notification settings will be available soon.'),
    },
    {
      id: 7,
      title: 'Security',
      icon: 'shield-checkmark-outline',
      onPress: () => Alert.alert('Coming Soon', 'Security settings will be available soon.'),
    },
    {
      id: 8,
      title: 'Help & Support',
      icon: 'help-circle-outline',
      onPress: () => Alert.alert('Help & Support', 'Contact us at support@smeapp.com'),
    },
    {
      id: 9,
      title: 'About',
      icon: 'information-circle-outline',
      onPress: () => Alert.alert('About SME App', 'Version 1.0.0\nBuild for small and medium enterprises'),
    },
  ];

  const handleCurrencyChange = async (selectedCurrency) => {
    try {
      const { error } = await updateCurrency(selectedCurrency);
      if (error) {
        Alert.alert('Error', 'Failed to update currency preference');
      } else {
        Alert.alert('Success', 'Currency preference updated successfully!');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update currency preference');
    }
    setShowCurrencyPicker(false);
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Logout', 
          style: 'destructive',
          onPress: async () => {
            await signOut();
            navigation.reset({
              index: 0,
              routes: [{ name: 'Welcome' }],
            });
          }
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 30 }}>
        {/* Header */}
        <View style={[styles.header, { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg }]}>
          <Text style={[
            styles.headerTitle,
            {
              fontSize: typography.textStyles.header.fontSize,
              fontWeight: typography.textStyles.header.fontWeight,
              color: colors.text.primary,
            }
          ]}>
            Profile
          </Text>
        </View>

        {/* Profile Card */}
        <View style={[
          styles.profileCard,
          {
            backgroundColor: colors.background.card,
            borderRadius: borderRadius.xl,
            marginHorizontal: spacing.lg,
            marginBottom: spacing.lg,
            padding: spacing.lg,
            ...shadows.md,
          }
        ]}>
          <View style={styles.profileHeader}>
            <View style={[
              styles.profileAvatar,
              {
                backgroundColor: fullProfile?.avatar_url ? 'transparent' : colors.primary.main,
                borderRadius: borderRadius.full,
                overflow: 'hidden',
              }
            ]}>
              {fullProfile?.avatar_url ? (
                <Image
                  source={{ uri: fullProfile.avatar_url }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              ) : (
                <Text style={[
                  styles.avatarText,
                  {
                    fontSize: typography.fontSize['2xl'],
                    fontWeight: typography.fontWeight.bold,
                    color: colors.text.inverse,
                  }
                ]}>
                  {profileData.firstName[0] || 'U'}{profileData.lastName[0] || 'U'}
                </Text>
              )}
            </View>
            <View style={styles.profileInfo}>
              <Text style={[
                styles.profileName,
                {
                  fontSize: typography.textStyles.title.fontSize,
                  fontWeight: typography.textStyles.title.fontWeight,
                  color: colors.text.primary,
                  marginBottom: spacing.xs,
                }
              ]}>
                {loading ? 'Loading...' : `${profileData.firstName} ${profileData.lastName}`}
              </Text>
              <Text style={[
                styles.profileEmail,
                {
                  fontSize: typography.fontSize.sm,
                  color: colors.text.secondary,
                  marginBottom: spacing.xs,
                }
              ]}>
                {profileData.email}
              </Text>
              <Text style={[
                styles.profileBusiness,
                {
                  fontSize: typography.fontSize.sm,
                  color: colors.text.secondary,
                }
              ]}>
                {profileData.businessName}
              </Text>
            </View>
          </View>
        </View>

        {/* Menu Items */}
        <View style={[styles.menuContainer, { paddingHorizontal: spacing.lg }]}>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.menuItem,
                {
                  backgroundColor: colors.background.card,
                  borderRadius: borderRadius.lg,
                  marginBottom: spacing.sm,
                  padding: spacing.md,
                  ...shadows.sm,
                }
              ]}
              onPress={item.onPress}
            >
              <View style={styles.menuItemLeft}>
                <Ionicons name={item.icon} size={24} color={colors.text.secondary} />
                <Text style={[
                  styles.menuItemText,
                  {
                    fontSize: typography.fontSize.base,
                    fontWeight: typography.fontWeight.medium,
                    color: colors.text.primary,
                    marginLeft: spacing.md,
                  }
                ]}>
                  {item.title}
                </Text>
              </View>
              {item.rightComponent || (
                <Ionicons name="chevron-forward" size={20} color={colors.text.disabled} />
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout Button */}
        <View style={[styles.logoutContainer, { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg }]}>
          <TouchableOpacity
            style={[
              styles.logoutButton,
              {
                backgroundColor: colors.status.error,
                borderRadius: borderRadius.lg,
                paddingVertical: spacing.md,
                alignItems: 'center',
              }
            ]}
            onPress={handleLogout}
          >
            <Text style={[
              styles.logoutText,
              {
                fontSize: typography.fontSize.base,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text.inverse,
              }
            ]}>
              Logout
            </Text>
          </TouchableOpacity>
        </View>

        <View style={{ paddingBottom: 100 }} />
      </ScrollView>

      <Modal
        visible={showCurrencyPicker}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowCurrencyPicker(false)}
      >
        <CurrencyPicker
          value={currency}
          onSelect={handleCurrencyChange}
        />
      </Modal>

      <EditProfileModal
        visible={showEditProfile}
        onClose={() => setShowEditProfile(false)}
        onProfileSaved={handleProfileSaved}
        currentProfile={fullProfile}
      />

      <InvoiceTemplateModal
        visible={showInvoiceTemplate}
        onClose={() => setShowInvoiceTemplate(false)}
        onTemplateSaved={handleTemplateSaved}
        currentTemplate={invoiceTemplate}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
  },
  headerTitle: {},
  profileCard: {},
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileAvatar: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 80,
    height: 80,
  },
  avatarText: {},
  profileInfo: {
    flex: 1,
    marginLeft: 16,
  },
  profileName: {},
  profileEmail: {},
  profileBusiness: {},
  menuContainer: {},
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuItemText: {},
  toggleSwitch: {
    width: 44,
    height: 24,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleKnob: {
    width: 20,
    height: 20,
  },
  currencyText: {},
  logoutContainer: {},
  logoutButton: {},
  logoutText: {},
});

export default ProfileScreen; 