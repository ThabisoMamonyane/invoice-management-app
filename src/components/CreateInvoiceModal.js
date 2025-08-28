import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { invoicesService, customersService } from '../services/dataServices';
import Input from './Input';
import Button from './Button';

const CreateInvoiceModal = ({ visible, onClose, onInvoiceCreated }) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [formData, setFormData] = useState({
    customerId: '',
    subtotal: '',
    taxAmount: '',
    totalAmount: '',
    dueDate: '',
    notes: ''
  });

  useEffect(() => {
    if (visible) {
      loadCustomers();
    }
  }, [visible]);

  const loadCustomers = async () => {
    try {
      const { data } = await customersService.getAll();
      setCustomers(data || []);
    } catch (error) {
      console.error('Error loading customers:', error);
    }
  };

  const handleCreate = async () => {
    if (!formData.customerId || !formData.totalAmount) {
      Alert.alert('Error', 'Please select a customer and enter total amount');
      return;
    }

    try {
      setLoading(true);
      
      // Set due date to 30 days from now if not provided
      const dueDate = formData.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      const invoiceData = {
        customer_id: formData.customerId,
        subtotal: parseFloat(formData.subtotal || formData.totalAmount),
        tax_amount: parseFloat(formData.taxAmount || 0),
        total_amount: parseFloat(formData.totalAmount),
        due_date: dueDate,
        notes: formData.notes,
        status: 'sent'
      };

      const { data, error } = await invoicesService.create(invoiceData);
      
      if (error) {
        Alert.alert('Error', 'Failed to create invoice');
        return;
      }

      Alert.alert('Success', 'Invoice created successfully!');
      onInvoiceCreated();
      handleClose();

    } catch (error) {
      console.error('Error creating invoice:', error);
      Alert.alert('Error', 'Failed to create invoice');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      customerId: '',
      subtotal: '',
      taxAmount: '',
      totalAmount: '',
      dueDate: '',
      notes: ''
    });
    setSelectedCustomer(null);
    onClose();
  };

  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Auto-calculate total when subtotal or tax changes
    if (field === 'subtotal' || field === 'taxAmount') {
      const subtotal = parseFloat(field === 'subtotal' ? value : formData.subtotal || 0);
      const tax = parseFloat(field === 'taxAmount' ? value : formData.taxAmount || 0);
      const total = subtotal + tax;
      if (!isNaN(total)) {
        setFormData(prev => ({ ...prev, totalAmount: total.toString() }));
      }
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
        <View style={[styles.header, { borderBottomColor: colors.border.light, paddingHorizontal: spacing.lg, paddingVertical: spacing.md }]}>
          <Text style={[styles.title, { color: colors.text.primary, fontSize: typography.textStyles.header.fontSize, fontWeight: typography.textStyles.header.fontWeight }]}>
            Create Invoice
          </Text>
          <TouchableOpacity onPress={handleClose}>
            <Ionicons name="close" size={24} color={colors.text.secondary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.md }}>
          {/* Customer Selection */}
          <View style={{ marginBottom: spacing.lg }}>
            <Text style={[styles.label, { color: colors.text.primary, marginBottom: spacing.sm }]}>
              Select Customer
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {customers.map(customer => (
                <TouchableOpacity
                  key={customer.id}
                  style={[
                    styles.customerCard,
                    {
                      backgroundColor: formData.customerId === customer.id ? colors.primary.main : colors.background.card,
                      borderRadius: borderRadius.lg,
                      padding: spacing.sm,
                      marginRight: spacing.sm,
                      minWidth: 120,
                    }
                  ]}
                  onPress={() => {
                    setFormData(prev => ({ ...prev, customerId: customer.id }));
                    setSelectedCustomer(customer);
                  }}
                >
                  <Text style={[
                    styles.customerName,
                    {
                      color: formData.customerId === customer.id ? colors.text.inverse : colors.text.primary,
                      fontSize: typography.fontSize.sm,
                      fontWeight: typography.fontWeight.medium,
                    }
                  ]}>
                    {customer.name}
                  </Text>
                  {customer.company && (
                    <Text style={[
                      styles.customerCompany,
                      {
                        color: formData.customerId === customer.id ? colors.text.inverse : colors.text.secondary,
                        fontSize: typography.fontSize.xs,
                      }
                    ]}>
                      {customer.company}
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Amount Fields */}
          <Input
            label="Subtotal"
            value={formData.subtotal}
            onChangeText={(value) => updateFormData('subtotal', value)}
            keyboardType="numeric"
            placeholder="0.00"
          />

          <Input
            label="Tax Amount"
            value={formData.taxAmount}
            onChangeText={(value) => updateFormData('taxAmount', value)}
            keyboardType="numeric"
            placeholder="0.00"
          />

          <Input
            label="Total Amount"
            value={formData.totalAmount}
            onChangeText={(value) => updateFormData('totalAmount', value)}
            keyboardType="numeric"
            placeholder="0.00"
          />

          <Input
            label="Due Date (YYYY-MM-DD)"
            value={formData.dueDate}
            onChangeText={(value) => updateFormData('dueDate', value)}
            placeholder="2024-03-01"
          />

          <Input
            label="Notes"
            value={formData.notes}
            onChangeText={(value) => updateFormData('notes', value)}
            placeholder="Additional notes..."
            multiline
            numberOfLines={3}
          />
        </ScrollView>

        <View style={[styles.footer, { paddingHorizontal: spacing.lg, paddingVertical: spacing.md }]}>
          <Button
            title={loading ? "Creating..." : "Create Invoice"}
            onPress={handleCreate}
            disabled={loading}
            size="large"
            style={{ width: '100%' }}
          />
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
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
  customerCard: {
    alignItems: 'center',
  },
  customerName: {},
  customerCompany: {},
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
});

export default CreateInvoiceModal; 