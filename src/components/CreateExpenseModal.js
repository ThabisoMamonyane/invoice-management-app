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
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../context/ThemeContext';
import { expensesService, suppliersService } from '../services/dataServices';
import Input from './Input';
import Button from './Button';

const CreateExpenseModal = ({ 
  visible, 
  onClose, 
  onExpenseSaved, 
  editingExpense = null,
  categories = []
}) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  const [loading, setLoading] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    expense_date: new Date(),
    category_id: '',
    supplier_id: '',
    payment_method: 'cash',
    reference_number: '',
    tax_deductible: true,
    status: 'paid',
    notes: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (visible) {
      loadSuppliers();
      if (editingExpense) {
        setFormData({
          description: editingExpense.description || '',
          amount: editingExpense.amount?.toString() || '',
          expense_date: editingExpense.expense_date ? new Date(editingExpense.expense_date) : new Date(),
          category_id: editingExpense.category_id || '',
          supplier_id: editingExpense.supplier_id || '',
          payment_method: editingExpense.payment_method || 'cash',
          reference_number: editingExpense.reference_number || '',
          tax_deductible: editingExpense.tax_deductible ?? true,
          status: editingExpense.status || 'paid',
          notes: editingExpense.notes || '',
        });
      } else {
        resetForm();
      }
    }
  }, [visible, editingExpense]);

  const loadSuppliers = async () => {
    try {
      const { data, error } = await suppliersService.getAll();
      if (error) {
        console.error('Error loading suppliers:', error);
        return;
      }
      setSuppliers(data || []);
    } catch (error) {
      console.error('Error loading suppliers:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      description: '',
      amount: '',
      expense_date: new Date(),
      category_id: '',
      supplier_id: '',
      payment_method: 'cash',
      reference_number: '',
      tax_deductible: true,
      status: 'paid',
      notes: '',
    });
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }

    if (!formData.amount.trim()) {
      newErrors.amount = 'Amount is required';
    } else if (isNaN(parseFloat(formData.amount)) || parseFloat(formData.amount) <= 0) {
      newErrors.amount = 'Please enter a valid amount';
    }

    if (!formData.category_id) {
      newErrors.category_id = 'Category is required';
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

      const expenseData = {
        description: formData.description.trim(),
        amount: parseFloat(formData.amount),
        expense_date: formData.expense_date.toISOString().split('T')[0],
        category_id: formData.category_id,
        supplier_id: formData.supplier_id || null,
        payment_method: formData.payment_method,
        reference_number: formData.reference_number.trim() || null,
        tax_deductible: formData.tax_deductible,
        status: formData.status,
        notes: formData.notes.trim() || null,
      };

      let result;
      if (editingExpense) {
        result = await expensesService.update(editingExpense.id, expenseData);
      } else {
        result = await expensesService.create(expenseData);
      }

      if (result.error) {
        Alert.alert('Error', `Failed to ${editingExpense ? 'update' : 'create'} expense`);
        return;
      }

      Alert.alert(
        'Success',
        `Expense ${editingExpense ? 'updated' : 'created'} successfully!`,
        [{ text: 'OK', onPress: onExpenseSaved }]
      );
    } catch (error) {
      console.error('Error saving expense:', error);
      Alert.alert('Error', `Failed to ${editingExpense ? 'update' : 'create'} expense`);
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

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      updateFormData('expense_date', selectedDate);
    }
  };

  const paymentMethods = [
    { value: 'cash', label: 'Cash' },
    { value: 'card', label: 'Card' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'check', label: 'Check' },
    { value: 'other', label: 'Other' },
  ];

  const statusOptions = [
    { value: 'paid', label: 'Paid' },
    { value: 'pending', label: 'Pending' },
    { value: 'cancelled', label: 'Cancelled' },
  ];

  const renderPickerButton = (label, value, options, onSelect, error) => (
    <View style={styles.inputGroup}>
      <Text style={[styles.label, { color: colors.text.primary }]}>
        {label}
      </Text>
      <TouchableOpacity
        style={[
          styles.pickerButton,
          {
            backgroundColor: colors.background.secondary,
            borderColor: error ? colors.status.error : colors.border.light,
            borderRadius: borderRadius.md,
          },
        ]}
        onPress={() => {
          Alert.alert(
            label,
            'Select an option',
            options.map(option => ({
              text: option.label,
              onPress: () => onSelect(option.value),
            }))
          );
        }}
      >
        <Text
          style={[
            styles.pickerText,
            {
              color: value ? colors.text.primary : colors.text.disabled,
            },
          ]}
        >
          {value ? options.find(opt => opt.value === value)?.label : `Select ${label.toLowerCase()}`}
        </Text>
        <Ionicons name="chevron-down" size={20} color={colors.text.secondary} />
      </TouchableOpacity>
      {error && (
        <Text style={[styles.errorText, { color: colors.status.error }]}>
          {error}
        </Text>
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
            {editingExpense ? 'Edit Expense' : 'New Expense'}
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={[styles.form, { paddingHorizontal: spacing.lg, paddingTop: spacing.lg }]}>
            
            {/* Description */}
            <Input
              label="Description"
              placeholder="Enter expense description"
              value={formData.description}
              onChangeText={(value) => updateFormData('description', value)}
              error={errors.description}
            />

            {/* Amount */}
            <Input
              label="Amount"
              placeholder="Enter amount"
              value={formData.amount}
              onChangeText={(value) => updateFormData('amount', value)}
              keyboardType="decimal-pad"
              error={errors.amount}
            />

            {/* Date */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text.primary }]}>
                Expense Date
              </Text>
              <TouchableOpacity
                style={[
                  styles.dateButton,
                  {
                    backgroundColor: colors.background.secondary,
                    borderColor: colors.border.light,
                    borderRadius: borderRadius.md,
                  },
                ]}
                onPress={() => setShowDatePicker(true)}
              >
                <Ionicons name="calendar-outline" size={20} color={colors.text.secondary} />
                <Text
                  style={[
                    styles.dateText,
                    {
                      color: colors.text.primary,
                      marginLeft: spacing.sm,
                    },
                  ]}
                >
                  {formData.expense_date.toLocaleDateString()}
                </Text>
              </TouchableOpacity>
            </View>

            {showDatePicker && (
              <DateTimePicker
                value={formData.expense_date}
                mode="date"
                display="default"
                onChange={onDateChange}
              />
            )}

            {/* Category */}
            {renderPickerButton(
              'Category',
              formData.category_id,
              categories.map(cat => ({ value: cat.id, label: cat.name })),
              (value) => updateFormData('category_id', value),
              errors.category_id
            )}

            {/* Supplier (Optional) */}
            {renderPickerButton(
              'Supplier (Optional)',
              formData.supplier_id,
              [
                { value: '', label: 'No Supplier' },
                ...suppliers.map(supplier => ({ value: supplier.id, label: supplier.name }))
              ],
              (value) => updateFormData('supplier_id', value),
              null
            )}

            {/* Payment Method */}
            {renderPickerButton(
              'Payment Method',
              formData.payment_method,
              paymentMethods,
              (value) => updateFormData('payment_method', value),
              null
            )}

            {/* Status */}
            {renderPickerButton(
              'Status',
              formData.status,
              statusOptions,
              (value) => updateFormData('status', value),
              null
            )}

            {/* Reference Number */}
            <Input
              label="Reference Number (Optional)"
              placeholder="Enter reference number"
              value={formData.reference_number}
              onChangeText={(value) => updateFormData('reference_number', value)}
            />

            {/* Tax Deductible Toggle */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text.primary }]}>
                Tax Deductible
              </Text>
              <TouchableOpacity
                style={[
                  styles.toggleButton,
                  {
                    backgroundColor: formData.tax_deductible 
                      ? colors.primary.main 
                      : colors.background.secondary,
                    borderRadius: borderRadius.md,
                  },
                ]}
                onPress={() => updateFormData('tax_deductible', !formData.tax_deductible)}
              >
                <Text
                  style={[
                    styles.toggleText,
                    {
                      color: formData.tax_deductible ? 'white' : colors.text.primary,
                    },
                  ]}
                >
                  {formData.tax_deductible ? 'Yes' : 'No'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Notes */}
            <Input
              label="Notes (Optional)"
              placeholder="Enter any additional notes"
              value={formData.notes}
              onChangeText={(value) => updateFormData('notes', value)}
              multiline
              numberOfLines={3}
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
            title={editingExpense ? 'Update Expense' : 'Create Expense'}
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
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    minHeight: 48,
  },
  pickerText: {
    fontSize: 16,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    minHeight: 48,
  },
  dateText: {
    fontSize: 16,
  },
  toggleButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  toggleText: {
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 14,
    marginTop: 4,
  },
  footer: {
    borderTopWidth: 1,
  },
});

export default CreateExpenseModal; 