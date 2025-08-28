import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useCurrencyFormat } from '../hooks/useCurrencyFormat';
import Button from './Button';
import Input from './Input';

const PaymentModal = ({ visible, onClose, invoice, onPaymentRecorded }) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  const { formatAmount } = useCurrencyFormat();

  const [loading, setLoading] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [showMethodPicker, setShowMethodPicker] = useState(false);
  const [errors, setErrors] = useState({});

  const paymentMethods = [
    { value: 'cash', label: 'Cash', icon: 'cash-outline' },
    { value: 'bank_transfer', label: 'Bank Transfer', icon: 'card-outline' },
    { value: 'credit_card', label: 'Credit Card', icon: 'card-outline' },
    { value: 'debit_card', label: 'Debit Card', icon: 'card-outline' },
    { value: 'paypal', label: 'PayPal', icon: 'logo-paypal' },
    { value: 'stripe', label: 'Stripe', icon: 'card-outline' },
    { value: 'check', label: 'Check/Cheque', icon: 'document-outline' },
    { value: 'other', label: 'Other', icon: 'ellipsis-horizontal-outline' },
  ];

  const resetForm = () => {
    setPaymentAmount('');
    setPaymentMethod('');
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setPaymentReference('');
    setPaymentNotes('');
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};

    if (!paymentAmount || parseFloat(paymentAmount) <= 0) {
      newErrors.amount = 'Please enter a valid payment amount';
    }

    const amount = parseFloat(paymentAmount);
    const remainingAmount = (invoice?.total_amount || 0) - (invoice?.paid_amount || 0);
    
    if (amount > remainingAmount) {
      newErrors.amount = `Payment amount cannot exceed remaining balance of ${formatAmount(remainingAmount)}`;
    }

    if (!paymentMethod) {
      newErrors.method = 'Please select a payment method';
    }

    if (!paymentDate) {
      newErrors.date = 'Please select payment date';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRecordPayment = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);

      const paymentData = {
        invoice_id: invoice.id,
        amount: parseFloat(paymentAmount),
        payment_method: paymentMethod,
        payment_date: paymentDate,
        reference_number: paymentReference.trim() || null,
        notes: paymentNotes.trim() || null,
      };

      // Calculate new paid amount and status
      const newPaidAmount = (invoice.paid_amount || 0) + parseFloat(paymentAmount);
      const totalAmount = invoice.total_amount || 0;
      const newStatus = newPaidAmount >= totalAmount ? 'paid' : 'partially_paid';

      const invoiceUpdate = {
        paid_amount: newPaidAmount,
        status: newStatus,
      };

      await onPaymentRecorded(paymentData, invoiceUpdate);
      resetForm();
      onClose();

    } catch (error) {
      console.error('Error recording payment:', error);
      Alert.alert('Error', 'Failed to record payment');
    } finally {
      setLoading(false);
    }
  };

  const getRemainingAmount = () => {
    const total = invoice?.total_amount || 0;
    const paid = invoice?.paid_amount || 0;
    return Math.max(0, total - paid);
  };

  const getSelectedMethod = () => {
    return paymentMethods.find(method => method.value === paymentMethod);
  };

  if (!visible || !invoice) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
        {/* Header */}
        <View style={[
          styles.header,
          {
            borderBottomColor: colors.border.light,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          }
        ]}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.text.secondary} />
          </TouchableOpacity>
          
          <Text style={[
            styles.headerTitle,
            {
              fontSize: typography.textStyles.header.fontSize,
              fontWeight: typography.textStyles.header.fontWeight,
              color: colors.text.primary,
            }
          ]}>
            Record Payment
          </Text>
          
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={[styles.form, { paddingHorizontal: spacing.lg, paddingTop: spacing.lg }]}>
            
            {/* Invoice Summary */}
            <View style={[
              styles.invoiceSummary,
              {
                backgroundColor: colors.background.card,
                borderRadius: borderRadius.lg,
                padding: spacing.md,
                marginBottom: spacing.lg,
                ...shadows.sm,
              }
            ]}>
              <Text style={[
                styles.summaryTitle,
                {
                  fontSize: typography.fontSize.lg,
                  fontWeight: typography.fontWeight.semibold,
                  color: colors.text.primary,
                  marginBottom: spacing.md,
                }
              ]}>
                {invoice.invoice_number}
              </Text>

              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>
                  Customer:
                </Text>
                <Text style={[styles.summaryValue, { color: colors.text.primary }]}>
                  {invoice.customers?.name || 'Unknown'}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>
                  Total Amount:
                </Text>
                <Text style={[styles.summaryValue, { color: colors.text.primary, fontWeight: typography.fontWeight.semibold }]}>
                  {formatAmount(invoice.total_amount || 0)}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>
                  Paid Amount:
                </Text>
                <Text style={[styles.summaryValue, { color: colors.status.success }]}>
                  {formatAmount(invoice.paid_amount || 0)}
                </Text>
              </View>

              <View style={[styles.summaryRow, { borderTopWidth: 1, borderTopColor: colors.border.light, paddingTop: spacing.sm, marginTop: spacing.sm }]}>
                <Text style={[styles.summaryLabel, { color: colors.text.primary, fontWeight: typography.fontWeight.semibold }]}>
                  Remaining:
                </Text>
                <Text style={[styles.summaryValue, { color: colors.primary.main, fontWeight: typography.fontWeight.bold, fontSize: typography.fontSize.lg }]}>
                  {formatAmount(getRemainingAmount())}
                </Text>
              </View>
            </View>

            {/* Payment Form */}
            <View style={styles.section}>
              <Text style={[
                styles.sectionTitle,
                {
                  fontSize: typography.fontSize.base,
                  fontWeight: typography.fontWeight.semibold,
                  color: colors.text.primary,
                  marginBottom: spacing.md,
                }
              ]}>
                Payment Details
              </Text>

              {/* Payment Amount */}
              <Input
                label="Payment Amount *"
                value={paymentAmount}
                onChangeText={setPaymentAmount}
                placeholder={formatAmount(getRemainingAmount())}
                keyboardType="numeric"
                error={errors.amount}
              />

              {/* Quick Amount Buttons */}
              <View style={styles.quickAmountButtons}>
                <TouchableOpacity
                  style={[
                    styles.quickButton,
                    {
                      backgroundColor: colors.background.surface,
                      borderColor: colors.border.light,
                      borderWidth: 1,
                      borderRadius: borderRadius.md,
                      paddingHorizontal: spacing.sm,
                      paddingVertical: spacing.xs,
                      marginRight: spacing.sm,
                    }
                  ]}
                  onPress={() => setPaymentAmount((getRemainingAmount() / 2).toFixed(2))}
                >
                  <Text style={[styles.quickButtonText, { color: colors.text.primary, fontSize: typography.fontSize.sm }]}>
                    50%
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.quickButton,
                    {
                      backgroundColor: colors.primary.main,
                      borderRadius: borderRadius.md,
                      paddingHorizontal: spacing.sm,
                      paddingVertical: spacing.xs,
                    }
                  ]}
                  onPress={() => setPaymentAmount(getRemainingAmount().toFixed(2))}
                >
                  <Text style={[styles.quickButtonText, { color: colors.text.inverse, fontSize: typography.fontSize.sm }]}>
                    Full Amount
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Payment Method */}
              <View style={{ marginTop: spacing.md }}>
                <Text style={[
                  styles.inputLabel,
                  {
                    fontSize: typography.fontSize.sm,
                    fontWeight: typography.fontWeight.medium,
                    color: colors.text.primary,
                    marginBottom: spacing.sm,
                  }
                ]}>
                  Payment Method *
                </Text>

                <TouchableOpacity
                  style={[
                    styles.methodPicker,
                    {
                      backgroundColor: colors.background.surface,
                      borderColor: errors.method ? colors.status.error : colors.border.light,
                      borderWidth: 1,
                      borderRadius: borderRadius.lg,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.md,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }
                  ]}
                  onPress={() => setShowMethodPicker(true)}
                >
                  <View style={styles.methodDisplay}>
                    {getSelectedMethod() && (
                      <Ionicons 
                        name={getSelectedMethod().icon} 
                        size={20} 
                        color={colors.text.primary} 
                        style={{ marginRight: spacing.sm }}
                      />
                    )}
                    <Text style={[
                      styles.methodText,
                      {
                        fontSize: typography.fontSize.base,
                        color: getSelectedMethod() ? colors.text.primary : colors.text.disabled,
                      }
                    ]}>
                      {getSelectedMethod()?.label || 'Select payment method'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={20} color={colors.text.secondary} />
                </TouchableOpacity>

                {errors.method && (
                  <Text style={[styles.errorText, { color: colors.status.error, marginTop: spacing.xs }]}>
                    {errors.method}
                  </Text>
                )}
              </View>

              {/* Payment Date */}
              <Input
                label="Payment Date *"
                value={paymentDate}
                onChangeText={setPaymentDate}
                placeholder="YYYY-MM-DD"
                error={errors.date}
              />

              {/* Reference Number */}
              <Input
                label="Reference Number (Optional)"
                value={paymentReference}
                onChangeText={setPaymentReference}
                placeholder="Transaction ID, Check number, etc."
              />

              {/* Notes */}
              <Input
                label="Notes (Optional)"
                value={paymentNotes}
                onChangeText={setPaymentNotes}
                placeholder="Additional payment details..."
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Action Buttons */}
            <View style={[styles.actions, { marginTop: spacing.xl, paddingBottom: spacing.xl }]}>
              <Button
                title={loading ? 'Recording...' : 'Record Payment'}
                onPress={handleRecordPayment}
                disabled={loading}
                style={{ marginBottom: spacing.md }}
              />
              
              <Button
                title="Cancel"
                variant="secondary"
                onPress={onClose}
                disabled={loading}
              />
            </View>
          </View>
        </ScrollView>

        {/* Payment Method Picker Modal */}
        <Modal
          visible={showMethodPicker}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowMethodPicker(false)}
        >
          <SafeAreaView style={[styles.pickerContainer, { backgroundColor: colors.background.primary }]}>
            <View style={[
              styles.pickerHeader,
              {
                borderBottomColor: colors.border.light,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
              }
            ]}>
              <TouchableOpacity onPress={() => setShowMethodPicker(false)}>
                <Ionicons name="close" size={24} color={colors.text.secondary} />
              </TouchableOpacity>
              <Text style={[
                styles.pickerTitle,
                {
                  fontSize: typography.textStyles.header.fontSize,
                  fontWeight: typography.textStyles.header.fontWeight,
                  color: colors.text.primary,
                }
              ]}>
                Payment Method
              </Text>
              <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.methodsList}>
              {paymentMethods.map((method) => (
                <TouchableOpacity
                  key={method.value}
                  style={[
                    styles.methodItem,
                    {
                      backgroundColor: paymentMethod === method.value ? colors.primary.light : colors.background.card,
                      borderBottomColor: colors.border.light,
                      paddingVertical: spacing.md,
                      paddingHorizontal: spacing.lg,
                      flexDirection: 'row',
                      alignItems: 'center',
                    }
                  ]}
                  onPress={() => {
                    setPaymentMethod(method.value);
                    setShowMethodPicker(false);
                  }}
                >
                  <Ionicons 
                    name={method.icon} 
                    size={24} 
                    color={colors.text.primary} 
                    style={{ marginRight: spacing.md }}
                  />
                  <Text style={[
                    styles.methodItemText,
                    {
                      fontSize: typography.fontSize.base,
                      fontWeight: typography.fontWeight.medium,
                      color: colors.text.primary,
                    }
                  ]}>
                    {method.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </SafeAreaView>
        </Modal>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  content: {
    flex: 1,
  },
  form: {},
  invoiceSummary: {},
  summaryTitle: {},
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  section: {},
  sectionTitle: {},
  inputLabel: {},
  quickAmountButtons: {
    flexDirection: 'row',
    marginTop: 8,
    marginBottom: 16,
  },
  quickButton: {},
  quickButtonText: {},
  methodPicker: {},
  methodDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  methodText: {},
  errorText: {
    fontSize: 12,
  },
  actions: {},
  pickerContainer: {
    flex: 1,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  pickerTitle: {},
  methodsList: {
    flex: 1,
  },
  methodItem: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  methodItemText: {},
});

export default PaymentModal; 