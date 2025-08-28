import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { suppliersService } from '../services/dataServices';
import Input from './Input';
import Button from './Button';

const CreateSupplierModal = ({ 
  visible, 
  onClose, 
  onSupplierSaved, 
  editingSupplier = null 
}) => {
  const { colors, typography, spacing, borderRadius } = useTheme();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    contactPerson: '',
    email: '',
    phone: '',
    category: '',
    address: '',
    paymentTerms: 'Net 30',
    notes: ''
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (visible) {
      if (editingSupplier) {
        setFormData({
          name: editingSupplier.name || '',
          contactPerson: editingSupplier.contact_person || '',
          email: editingSupplier.email || '',
          phone: editingSupplier.phone || '',
          category: editingSupplier.category || '',
          address: editingSupplier.address || '',
          paymentTerms: editingSupplier.payment_terms || 'Net 30',
          notes: editingSupplier.notes || ''
        });
      } else {
        resetForm();
      }
    }
  }, [visible, editingSupplier]);

  const resetForm = () => {
    setFormData({
      name: '',
      contactPerson: '',
      email: '',
      phone: '',
      category: '',
      address: '',
      paymentTerms: 'Net 30',
      notes: ''
    });
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Supplier name is required';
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
      
      const supplierData = {
        name: formData.name.trim(),
        contact_person: formData.contactPerson.trim() || null,
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        category: formData.category.trim() || null,
        address: formData.address.trim() || null,
        payment_terms: formData.paymentTerms,
        notes: formData.notes.trim() || null,
        status: 'active',
        rating: 0.0
      };

      let result;
      if (editingSupplier) {
        result = await suppliersService.update(editingSupplier.id, supplierData);
      } else {
        result = await suppliersService.create(supplierData);
      }
      
      if (result.error) {
        Alert.alert('Error', `Failed to ${editingSupplier ? 'update' : 'create'} supplier`);
        return;
      }

      Alert.alert(
        'Success', 
        `Supplier ${editingSupplier ? 'updated' : 'created'} successfully!`
      );
      onSupplierSaved();
      handleClose();

    } catch (error) {
      console.error('Error saving supplier:', error);
      Alert.alert('Error', `Failed to ${editingSupplier ? 'update' : 'create'} supplier`);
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

  const paymentTermsOptions = ['Net 15', 'Net 30', 'Net 60', 'Due on Receipt', 'Cash on Delivery'];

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
            {editingSupplier ? 'Edit Supplier' : 'Add Supplier'}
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
            label="Supplier Name *"
            value={formData.name}
            onChangeText={(value) => updateFormData('name', value)}
            placeholder="ABC Supply Co."
            error={errors.name}
          />

          <Input
            label="Contact Person"
            value={formData.contactPerson}
            onChangeText={(value) => updateFormData('contactPerson', value)}
            placeholder="John Smith"
            error={errors.contactPerson}
          />

          <Input
            label="Email"
            value={formData.email}
            onChangeText={(value) => updateFormData('email', value)}
            placeholder="contact@abcsupply.com"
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
            label="Category"
            value={formData.category}
            onChangeText={(value) => updateFormData('category', value)}
            placeholder="Office Supplies, Equipment, etc."
            error={errors.category}
          />

          <View style={{ marginBottom: spacing.md }}>
            <Text style={[
              styles.label,
              {
                fontSize: typography.fontSize.sm,
                fontWeight: typography.fontWeight.medium,
                color: colors.text.primary,
                marginBottom: spacing.sm,
              }
            ]}>
              Payment Terms
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {paymentTermsOptions.map(term => (
                <TouchableOpacity
                  key={term}
                  style={[
                    styles.termOption,
                    {
                      backgroundColor: formData.paymentTerms === term ? colors.primary.main : colors.background.card,
                      borderRadius: borderRadius.lg,
                      padding: spacing.sm,
                      marginRight: spacing.sm,
                    }
                  ]}
                  onPress={() => updateFormData('paymentTerms', term)}
                >
                  <Text style={[
                    styles.termText,
                    {
                      color: formData.paymentTerms === term ? colors.text.inverse : colors.text.primary,
                      fontSize: typography.fontSize.sm,
                      fontWeight: typography.fontWeight.medium,
                    }
                  ]}>
                    {term}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <Input
            label="Address"
            value={formData.address}
            onChangeText={(value) => updateFormData('address', value)}
            placeholder="123 Business St, City, State 12345"
            multiline
            numberOfLines={3}
            error={errors.address}
          />

          <Input
            label="Notes"
            value={formData.notes}
            onChangeText={(value) => updateFormData('notes', value)}
            placeholder="Additional notes about this supplier..."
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
              title={loading ? "Saving..." : (editingSupplier ? "Update Supplier" : "Add Supplier")}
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
  label: {},
  termOption: {},
  termText: {},
  footer: {},
  buttonRow: {
    flexDirection: 'row',
  },
  button: {
    flex: 1,
  },
});

export default CreateSupplierModal; 