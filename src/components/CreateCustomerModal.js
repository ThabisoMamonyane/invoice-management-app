import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { customersService } from '../services/dataServices';
import Input from './Input';
import Button from './Button';
import CountryPicker from './CountryPicker';

const CreateCustomerModal = ({ 
  visible, 
  onClose, 
  onCustomerSaved, 
  editingCustomer = null 
}) => {
  const { colors, typography, spacing, borderRadius } = useTheme();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    address: '',
    notes: ''
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (visible) {
      if (editingCustomer) {
        setFormData({
          name: editingCustomer.name || '',
          email: editingCustomer.email || '',
          phone: editingCustomer.phone || '',
          company: editingCustomer.company || '',
          address: editingCustomer.address || '',
          notes: editingCustomer.notes || ''
        });
      } else {
        resetForm();
      }
    }
  }, [visible, editingCustomer]);

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      company: '',
      address: '',
      notes: ''
    });
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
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
      
      const customerData = {
        name: formData.name.trim(),
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        company: formData.company.trim() || null,
        address: formData.address.trim() || null,
        notes: formData.notes.trim() || null,
        status: 'active'
      };

      let result;
      if (editingCustomer) {
        result = await customersService.update(editingCustomer.id, customerData);
      } else {
        result = await customersService.create(customerData);
      }
      
      if (result.error) {
        Alert.alert('Error', `Failed to ${editingCustomer ? 'update' : 'create'} customer`);
        return;
      }

      Alert.alert(
        'Success', 
        `Customer ${editingCustomer ? 'updated' : 'created'} successfully!`
      );
      onCustomerSaved();
      handleClose();

    } catch (error) {
      console.error('Error saving customer:', error);
      Alert.alert('Error', `Failed to ${editingCustomer ? 'update' : 'create'} customer`);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={[styles.container, { backgroundColor: colors.background.primary }]}>
        <View style={[
          styles.header, 
          { 
            borderBottomColor: colors.border.light, 
            paddingHorizontal: spacing.lg, 
            paddingVertical: spacing.md 
          }
        ]}>
          <Text style={[
            styles.title, 
            { 
              color: colors.text.primary, 
              fontSize: typography.textStyles.header.fontSize, 
              fontWeight: typography.textStyles.header.fontWeight 
            }
          ]}>
            {editingCustomer ? 'Edit Customer' : 'Add Customer'}
          </Text>
          <TouchableOpacity onPress={handleClose}>
            <Ionicons name="close" size={24} color={colors.text.secondary} />
          </TouchableOpacity>
        </View>

        <ScrollView 
          style={styles.content} 
          contentContainerStyle={{ 
            paddingHorizontal: spacing.lg, 
            paddingVertical: spacing.md 
          }}
          showsVerticalScrollIndicator={false}
        >
          <Input
            label="Customer Name *"
            value={formData.name}
            onChangeText={(value) => updateFormData('name', value)}
            placeholder="John Smith"
            error={errors.name}
          />

          <Input
            label="Email"
            value={formData.email}
            onChangeText={(value) => updateFormData('email', value)}
            placeholder="john@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
          />

          <Input
            label="Phone Number"
            value={formData.phone}
            onChangeText={(value) => updateFormData('phone', value)}
            placeholder="+1 (555) 123-4567"
            keyboardType="phone-pad"
            error={errors.phone}
          />

          <Input
            label="Company"
            value={formData.company}
            onChangeText={(value) => updateFormData('company', value)}
            placeholder="Acme Corporation"
            error={errors.company}
          />

          <Input
            label="Address"
            value={formData.address}
            onChangeText={(value) => updateFormData('address', value)}
            placeholder="123 Main St, City, State 12345"
            multiline
            numberOfLines={3}
            error={errors.address}
          />

          <Input
            label="Notes"
            value={formData.notes}
            onChangeText={(value) => updateFormData('notes', value)}
            placeholder="Additional notes about this customer..."
            multiline
            numberOfLines={3}
            error={errors.notes}
          />

          <View style={{ height: spacing.xl }} />
        </ScrollView>

        <View style={[
          styles.footer, 
          { 
            paddingHorizontal: spacing.lg, 
            paddingVertical: spacing.md,
            borderTopWidth: 1,
            borderTopColor: colors.border.light
          }
        ]}>
          <View style={styles.buttonRow}>
            <Button
              title="Cancel"
              onPress={handleClose}
              variant="secondary"
              size="large"
              style={[styles.button, { marginRight: spacing.sm }]}
            />
            <Button
              title={loading ? "Saving..." : (editingCustomer ? "Update Customer" : "Add Customer")}
              onPress={handleSave}
              disabled={loading}
              size="large"
              style={styles.button}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  title: {},
  content: {
    flex: 1,
  },
  footer: {},
  buttonRow: {
    flexDirection: 'row',
  },
  button: {
    flex: 1,
  },
});

export default CreateCustomerModal; 