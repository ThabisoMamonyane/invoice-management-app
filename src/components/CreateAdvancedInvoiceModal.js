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
  ActivityIndicator,
  FlatList,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useCurrencyFormat } from '../hooks/useCurrencyFormat';
import { useCurrency } from '../context/CurrencyContext';
import { invoicesService, customersService, itemsService, profileService } from '../services/dataServices';
import pdfService from '../services/pdfService';
import Button from './Button';
import Input from './Input';
import PDFPreviewModal from './PDFPreviewModal';

const CreateAdvancedInvoiceModal = ({ visible, onClose, onInvoiceSaved, editingInvoice = null }) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  const { user } = useAuth();
  const { formatAmount } = useCurrencyFormat();
  const { currency } = useCurrency();

  // Form state
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [description, setDescription] = useState('');
  const [invoiceItems, setInvoiceItems] = useState([]);
  const [discountType, setDiscountType] = useState('none');
  const [discountValue, setDiscountValue] = useState('');
  const [vatRate, setVatRate] = useState('');
  const [notes, setNotes] = useState('');
  const [dueDate, setDueDate] = useState(new Date());
  
  // Modal states
  const [showCustomerPicker, setShowCustomerPicker] = useState(false);
  const [showItemPicker, setShowItemPicker] = useState(false);
  const [showDiscountPicker, setShowDiscountPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showPDFPreview, setShowPDFPreview] = useState(false);
  const [pdfUri, setPdfUri] = useState(null);

  // Form validation
  const [errors, setErrors] = useState({});

  const discountTypes = [
    { value: 'none', label: 'No Discount' },
    { value: 'percentage', label: 'Percentage (%)' },
    { value: 'amount', label: 'Fixed Amount' },
  ];

  useEffect(() => {
    if (visible) {
      loadData();
      if (editingInvoice) {
        populateForm();
      } else {
        resetForm();
      }
    }
  }, [visible, editingInvoice]);

  const loadData = async () => {
    try {
      const [customersResult, itemsResult] = await Promise.all([
        customersService.getAll(),
        itemsService.getAll(),
      ]);

      setCustomers(customersResult.data || []);
      setItems(itemsResult.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const populateForm = () => {
    if (editingInvoice) {
      const customer = customers.find(c => c.id === editingInvoice.customer_id);
      setSelectedCustomer(customer);
      setDescription(editingInvoice.description || '');
      setDiscountType(editingInvoice.discount_type || 'none');
      setDiscountValue(editingInvoice.discount_value?.toString() || '');
      setVatRate(editingInvoice.vat_rate?.toString() || '');
      setNotes(editingInvoice.notes || '');
      setDueDate(editingInvoice.due_date ? new Date(editingInvoice.due_date) : getDefaultDueDate());
      setInvoiceItems(editingInvoice.invoice_items || []);
    }
  };

  const resetForm = () => {
    setSelectedCustomer(null);
    setDescription('');
    setInvoiceItems([]);
    setDiscountType('none');
    setDiscountValue('');
    setVatRate('');
    setNotes('');
    setDueDate(getDefaultDueDate());
    setErrors({});
  };

  const addItem = (item) => {
    const existingItemIndex = invoiceItems.findIndex(invItem => invItem.item_id === item.id);
    
    if (existingItemIndex >= 0) {
      // Increase quantity if item already exists
      const updatedItems = [...invoiceItems];
      updatedItems[existingItemIndex].quantity += 1;
      updatedItems[existingItemIndex].total_price = 
        updatedItems[existingItemIndex].quantity * updatedItems[existingItemIndex].unit_price;
      setInvoiceItems(updatedItems);
    } else {
      // Add new item
      const newItem = {
        item_id: item.id,
        item_name: item.name,
        item_sku: item.sku,
        item_unit: item.unit || 'Each',
        description: item.name,
        quantity: 1,
        unit_price: parseFloat(item.price || 0),
        total_price: parseFloat(item.price || 0),
      };
      setInvoiceItems([...invoiceItems, newItem]);
    }
    setShowItemPicker(false);
  };

  const updateItemQuantity = (index, quantity) => {
    const updatedItems = [...invoiceItems];
    updatedItems[index].quantity = Math.max(1, parseInt(quantity) || 1);
    updatedItems[index].total_price = updatedItems[index].quantity * updatedItems[index].unit_price;
    setInvoiceItems(updatedItems);
  };

  const updateItemPrice = (index, price) => {
    const updatedItems = [...invoiceItems];
    updatedItems[index].unit_price = parseFloat(price) || 0;
    updatedItems[index].total_price = updatedItems[index].quantity * updatedItems[index].unit_price;
    setInvoiceItems(updatedItems);
  };

  const removeItem = (index) => {
    const updatedItems = invoiceItems.filter((_, i) => i !== index);
    setInvoiceItems(updatedItems);
  };

  const calculateTotals = () => {
    const subtotalBeforeDiscount = invoiceItems.reduce((sum, item) => sum + item.total_price, 0);
    
    let discountAmount = 0;
    if (discountType === 'percentage' && discountValue) {
      discountAmount = (subtotalBeforeDiscount * parseFloat(discountValue)) / 100;
    } else if (discountType === 'amount' && discountValue) {
      discountAmount = parseFloat(discountValue);
    }

    const subtotalAfterDiscount = subtotalBeforeDiscount - discountAmount;
    
    let vatAmount = 0;
    if (vatRate) {
      vatAmount = (subtotalAfterDiscount * parseFloat(vatRate)) / 100;
    }

    const totalAmount = subtotalAfterDiscount + vatAmount;

    return {
      subtotalBeforeDiscount,
      discountAmount,
      subtotalAfterDiscount,
      vatAmount,
      totalAmount,
    };
  };

  const totals = calculateTotals();

  const validateForm = () => {
    const newErrors = {};

    if (!selectedCustomer) {
      newErrors.customer = 'Please select a customer';
    }

    if (!description.trim()) {
      newErrors.description = 'Please enter an invoice description';
    }

    if (invoiceItems.length === 0) {
      newErrors.items = 'Please add at least one item';
    }

    if (!dueDate || !(dueDate instanceof Date)) {
      newErrors.dueDate = 'Please select a due date';
    }

    if (discountType === 'percentage' && discountValue && (parseFloat(discountValue) < 0 || parseFloat(discountValue) > 100)) {
      newErrors.discount = 'Percentage discount must be between 0 and 100';
    }

    if (discountType === 'amount' && discountValue && parseFloat(discountValue) < 0) {
      newErrors.discount = 'Discount amount cannot be negative';
    }

    if (vatRate && (parseFloat(vatRate) < 0 || parseFloat(vatRate) > 100)) {
      newErrors.vat = 'VAT rate must be between 0 and 100';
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

      const invoiceData = {
        customer_id: selectedCustomer.id,
        description: description.trim(),
        due_date: formatDateForDatabase(dueDate),
        subtotal_before_discount: totals.subtotalBeforeDiscount,
        discount_type: discountType,
        discount_value: discountType !== 'none' ? parseFloat(discountValue) || 0 : 0,
        discount_amount: totals.discountAmount,
        subtotal: totals.subtotalAfterDiscount,
        vat_rate: parseFloat(vatRate) || 0,
        vat_amount: totals.vatAmount,
        total_amount: totals.totalAmount,
        notes: notes.trim() || null,
        status: editingInvoice ? editingInvoice.status : 'sent',
        invoice_items: invoiceItems,
      };

      let result;
      if (editingInvoice) {
        result = await invoicesService.update(editingInvoice.id, invoiceData);
      } else {
        result = await invoicesService.create(invoiceData);
      }

      if (result.error) {
        Alert.alert('Error', `Failed to ${editingInvoice ? 'update' : 'create'} invoice`);
        return;
      }

      Alert.alert(
        'Success',
        `Invoice ${editingInvoice ? 'updated' : 'created'} successfully!`,
        [{ text: 'OK', onPress: () => {
          onInvoiceSaved();
          onClose();
        }}]
      );

    } catch (error) {
      console.error('Error saving invoice:', error);
      Alert.alert('Error', `Failed to ${editingInvoice ? 'update' : 'create'} invoice`);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAndSend = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);

      const invoiceData = {
        customer_id: selectedCustomer.id,
        description: description.trim(),
        due_date: formatDateForDatabase(dueDate),
        subtotal_before_discount: totals.subtotalBeforeDiscount,
        discount_type: discountType,
        discount_value: discountType !== 'none' ? parseFloat(discountValue) || 0 : 0,
        discount_amount: totals.discountAmount,
        subtotal: totals.subtotalAfterDiscount,
        vat_rate: parseFloat(vatRate) || 0,
        vat_amount: totals.vatAmount,
        total_amount: totals.totalAmount,
        notes: notes.trim() || null,
        status: 'sent', // Always set to sent for Save & Send
        invoice_items: invoiceItems,
      };

      let result;
      if (editingInvoice) {
        result = await invoicesService.update(editingInvoice.id, invoiceData);
      } else {
        result = await invoicesService.create(invoiceData);
      }

      if (result.error) {
        Alert.alert('Error', `Failed to ${editingInvoice ? 'update' : 'create'} invoice`);
        return;
      }

      // Generate and share PDF
      const savedInvoice = result.data;
      // Get user profile for PDF header
      const { data: profile } = await profileService.get();
      const pdfResult = await pdfService.generateInvoicePDF(savedInvoice, selectedCustomer, invoiceItems, profile || {});
      
      if (pdfResult.uri && !pdfResult.error) {
        await pdfService.sharePDF(pdfResult.uri, `Invoice_${savedInvoice.invoice_number}.pdf`);
      }

      Alert.alert(
        'Success',
        `Invoice ${editingInvoice ? 'updated' : 'created'} and sent successfully!`,
        [{ text: 'OK', onPress: () => {
          onInvoiceSaved();
          onClose();
        }}]
      );

    } catch (error) {
      console.error('Error saving and sending invoice:', error);
      Alert.alert('Error', `Failed to ${editingInvoice ? 'update' : 'create'} and send invoice`);
    } finally {
      setLoading(false);
    }
  };

  const handlePreviewPDF = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      
      // Create a temporary invoice object for preview
      const tempInvoice = {
        invoice_number: editingInvoice?.invoice_number || `INV-${Date.now()}`,
        created_at: editingInvoice?.created_at || new Date().toISOString(),
        due_date: formatDateForDatabase(dueDate),
        description: description.trim(),
        subtotal_before_discount: totals.subtotalBeforeDiscount,
        discount_type: discountType,
        discount_value: discountType !== 'none' ? parseFloat(discountValue) || 0 : 0,
        discount_amount: totals.discountAmount,
        subtotal: totals.subtotalAfterDiscount,
        vat_rate: parseFloat(vatRate) || 0,
        vat_amount: totals.vatAmount,
        total_amount: totals.totalAmount,
        notes: notes.trim() || null,
        status: 'draft',
      };

      // Get user profile for PDF header
      const { data: profile } = await profileService.get();
      const pdfResult = await pdfService.generateInvoicePDF(tempInvoice, selectedCustomer, invoiceItems, profile || {});
      
      if (pdfResult.uri && !pdfResult.error) {
        setPdfUri(pdfResult.uri);
        setShowPDFPreview(true);
      } else {
        Alert.alert('Error', 'Failed to generate PDF preview');
      }

    } catch (error) {
      console.error('Error generating PDF preview:', error);
      Alert.alert('Error', 'Failed to generate PDF preview');
    } finally {
      setLoading(false);
    }
  };

  const getTodayDate = () => {
    return new Date();
  };

  const getDefaultDueDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 30); // 30 days from today
    return date;
  };

  const formatDateForDisplay = (date) => {
    return date.toLocaleDateString();
  };

  const formatDateForDatabase = (date) => {
    return date.toISOString().split('T')[0];
  };

  if (!visible) return null;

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
            {editingInvoice ? 'Edit Invoice' : 'Create Invoice'}
          </Text>
          
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={handlePreviewPDF}
              disabled={loading}
              style={[
                styles.actionButton,
                {
                  backgroundColor: colors.background.secondary,
                  borderRadius: borderRadius.md,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xs,
                  marginRight: spacing.xs,
                }
              ]}
            >
              <Ionicons name="eye-outline" size={16} color={colors.text.primary} />
            </TouchableOpacity>
            
            <TouchableOpacity
              onPress={handleSave}
              disabled={loading}
              style={[
                styles.actionButton,
                {
                  backgroundColor: colors.background.secondary,
                  borderRadius: borderRadius.md,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xs,
                  marginRight: spacing.xs,
                }
              ]}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.text.primary} />
              ) : (
                <Ionicons name="save-outline" size={16} color={colors.text.primary} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={[styles.form, { paddingHorizontal: spacing.lg, paddingTop: spacing.lg }]}>
            
            {/* Customer Selection */}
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
                Customer Information
              </Text>

              <TouchableOpacity
                style={[
                  styles.customerPicker,
                  {
                    backgroundColor: colors.background.surface,
                    borderColor: errors.customer ? colors.status.error : colors.border.light,
                    borderRadius: borderRadius.lg,
                    borderWidth: 1,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.md,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }
                ]}
                onPress={() => setShowCustomerPicker(true)}
              >
                <Text style={[
                  styles.customerText,
                  {
                    fontSize: typography.fontSize.base,
                    color: selectedCustomer ? colors.text.primary : colors.text.disabled,
                  }
                ]}>
                  {selectedCustomer ? `${selectedCustomer.name}${selectedCustomer.company ? ` (${selectedCustomer.company})` : ''}` : 'Select a customer'}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.text.secondary} />
              </TouchableOpacity>

              {errors.customer && (
                <Text style={[styles.errorText, { color: colors.status.error, marginTop: spacing.xs }]}>
                  {errors.customer}
                </Text>
              )}
            </View>

            {/* Invoice Details */}
            <View style={[styles.section, { marginTop: spacing.lg }]}>
              <Text style={[
                styles.sectionTitle,
                {
                  fontSize: typography.fontSize.base,
                  fontWeight: typography.fontWeight.semibold,
                  color: colors.text.primary,
                  marginBottom: spacing.md,
                }
              ]}>
                Invoice Details
              </Text>

              <Input
                label="Description *"
                value={description}
                onChangeText={setDescription}
                placeholder="Brief description of the invoice"
                error={errors.description}
              />

              <View style={{ marginBottom: spacing.md }}>
                <Text style={[
                  {
                    fontSize: typography.fontSize.sm,
                    fontWeight: typography.fontWeight.medium,
                    color: colors.text.primary,
                    marginBottom: spacing.sm,
                  }
                ]}>
                  Due Date *
                </Text>
                <TouchableOpacity
                  style={[
                    {
                      backgroundColor: colors.background.card,
                      borderColor: errors.dueDate ? colors.status.error : colors.border.light,
                      borderWidth: 1,
                      borderRadius: borderRadius.lg,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }
                  ]}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text style={[
                    {
                      fontSize: typography.fontSize.base,
                      color: colors.text.primary,
                    }
                  ]}>
                    {formatDateForDisplay(dueDate)}
                  </Text>
                  <Ionicons name="calendar-outline" size={20} color={colors.text.secondary} />
                </TouchableOpacity>
                {errors.dueDate && (
                  <Text style={[
                    {
                      color: colors.status.error,
                      fontSize: 12,
                      marginTop: spacing.xs,
                    }
                  ]}>
                    {errors.dueDate}
                  </Text>
                )}
              </View>
            </View>

            {/* Items Section */}
            <View style={[styles.section, { marginTop: spacing.lg }]}>
              <View style={styles.sectionHeader}>
                <Text style={[
                  styles.sectionTitle,
                  {
                    fontSize: typography.fontSize.base,
                    fontWeight: typography.fontWeight.semibold,
                    color: colors.text.primary,
                  }
                ]}>
                  Items
                </Text>
                <TouchableOpacity
                  onPress={() => setShowItemPicker(true)}
                  style={[
                    styles.addItemButton,
                    {
                      backgroundColor: colors.primary.main,
                      borderRadius: borderRadius.md,
                      paddingHorizontal: spacing.sm,
                      paddingVertical: spacing.xs,
                    }
                  ]}
                >
                  <Ionicons name="add" size={16} color={colors.text.inverse} />
                  <Text style={[
                    styles.addItemText,
                    {
                      fontSize: typography.fontSize.sm,
                      fontWeight: typography.fontWeight.medium,
                      color: colors.text.inverse,
                      marginLeft: spacing.xs,
                    }
                  ]}>
                    Add Item
                  </Text>
                </TouchableOpacity>
              </View>

              {errors.items && (
                <Text style={[styles.errorText, { color: colors.status.error, marginBottom: spacing.sm }]}>
                  {errors.items}
                </Text>
              )}

              {/* Invoice Items List */}
              {invoiceItems.map((item, index) => (
                <View key={index} style={[
                  styles.invoiceItem,
                  {
                    backgroundColor: colors.background.surface,
                    borderRadius: borderRadius.lg,
                    padding: spacing.md,
                    marginBottom: spacing.sm,
                    borderWidth: 1,
                    borderColor: colors.border.light,
                  }
                ]}>
                  <View style={styles.itemHeader}>
                    <Text style={[
                      styles.itemName,
                      {
                        fontSize: typography.fontSize.base,
                        fontWeight: typography.fontWeight.medium,
                        color: colors.text.primary,
                        flex: 1,
                      }
                    ]}>
                      {item.item_name}
                    </Text>
                    <TouchableOpacity onPress={() => removeItem(index)}>
                      <Ionicons name="trash-outline" size={16} color={colors.status.error} />
                    </TouchableOpacity>
                  </View>

                  {item.item_sku && (
                    <Text style={[
                      styles.itemSku,
                      {
                        fontSize: typography.fontSize.sm,
                        color: colors.text.secondary,
                        marginTop: spacing.xs,
                      }
                    ]}>
                      SKU: {item.item_sku}
                    </Text>
                  )}

                  <View style={styles.itemDetails}>
                    <View style={styles.itemQuantity}>
                      <Text style={[
                        styles.itemLabel,
                        {
                          fontSize: typography.fontSize.sm,
                          color: colors.text.secondary,
                          marginBottom: spacing.xs,
                        }
                      ]}>
                        Qty
                      </Text>
                      <Input
                        value={item.quantity.toString()}
                        onChangeText={(value) => updateItemQuantity(index, value)}
                        keyboardType="numeric"
                      />
                    </View>

                    <View style={styles.itemPrice}>
                      <Text style={[
                        styles.itemLabel,
                        {
                          fontSize: typography.fontSize.sm,
                          color: colors.text.secondary,
                          marginBottom: spacing.xs,
                        }
                      ]}>
                        Unit Price
                      </Text>
                      <Input
                        value={item.unit_price.toString()}
                        onChangeText={(value) => updateItemPrice(index, value)}
                        keyboardType="numeric"
                      />
                    </View>

                    <View style={styles.itemTotal}>
                      <Text style={[
                        styles.itemLabel,
                        {
                          fontSize: typography.fontSize.sm,
                          color: colors.text.secondary,
                          marginBottom: spacing.xs,
                        }
                      ]}>
                        Total
                      </Text>
                      <Text style={[
                        styles.itemTotalText,
                        {
                          fontSize: typography.fontSize.base,
                          fontWeight: typography.fontWeight.semibold,
                          color: colors.text.primary,
                          textAlign: 'right',
                          paddingVertical: spacing.sm,
                        }
                      ]}>
                        {formatAmount(item.total_price)}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>

            {/* Discount Section */}
            <View style={[styles.section, { marginTop: spacing.lg }]}>
              <Text style={[
                styles.sectionTitle,
                {
                  fontSize: typography.fontSize.base,
                  fontWeight: typography.fontWeight.semibold,
                  color: colors.text.primary,
                  marginBottom: spacing.md,
                }
              ]}>
                Discount (Optional)
              </Text>

              <TouchableOpacity
                style={[
                  styles.discountPicker,
                  {
                    backgroundColor: colors.background.surface,
                    borderColor: colors.border.light,
                    borderRadius: borderRadius.lg,
                    borderWidth: 1,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.md,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: spacing.sm,
                  }
                ]}
                onPress={() => setShowDiscountPicker(true)}
              >
                <Text style={[
                  styles.discountText,
                  {
                    fontSize: typography.fontSize.base,
                    color: colors.text.primary,
                  }
                ]}>
                  {discountTypes.find(dt => dt.value === discountType)?.label}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.text.secondary} />
              </TouchableOpacity>

              {discountType !== 'none' && (
                <Input
                  label={`Discount ${discountType === 'percentage' ? 'Percentage' : 'Amount'}`}
                  value={discountValue}
                  onChangeText={setDiscountValue}
                  placeholder={discountType === 'percentage' ? '10' : '100.00'}
                  keyboardType="numeric"
                  error={errors.discount}
                />
              )}
            </View>

            {/* VAT Section */}
            <View style={[styles.section, { marginTop: spacing.lg }]}>
              <Text style={[
                styles.sectionTitle,
                {
                  fontSize: typography.fontSize.base,
                  fontWeight: typography.fontWeight.semibold,
                  color: colors.text.primary,
                  marginBottom: spacing.md,
                }
              ]}>
                VAT (Optional)
              </Text>

              <Input
                label="VAT Rate (%)"
                value={vatRate}
                onChangeText={setVatRate}
                placeholder="20"
                keyboardType="numeric"
                error={errors.vat}
              />
            </View>

            {/* Notes */}
            <View style={[styles.section, { marginTop: spacing.lg }]}>
              <Input
                label="Notes (Optional)"
                value={notes}
                onChangeText={setNotes}
                placeholder="Additional notes or terms..."
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Invoice Summary */}
            <View style={[
              styles.summarySection,
              {
                backgroundColor: colors.background.card,
                borderRadius: borderRadius.lg,
                padding: spacing.md,
                marginTop: spacing.lg,
                ...shadows.sm,
              }
            ]}>
              <Text style={[
                styles.summaryTitle,
                {
                  fontSize: typography.fontSize.base,
                  fontWeight: typography.fontWeight.semibold,
                  color: colors.text.primary,
                  marginBottom: spacing.md,
                }
              ]}>
                Invoice Summary
              </Text>

              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>Subtotal</Text>
                <Text style={[styles.summaryValue, { color: colors.text.primary }]}>
                  {formatAmount(totals.subtotalBeforeDiscount)}
                </Text>
              </View>

              {totals.discountAmount > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>
                    Discount {discountType === 'percentage' ? `(${discountValue}%)` : ''}
                  </Text>
                  <Text style={[styles.summaryValue, { color: colors.status.error }]}>
                    -{formatAmount(totals.discountAmount)}
                  </Text>
                </View>
              )}

              {totals.vatAmount > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>
                    VAT ({vatRate}%)
                  </Text>
                  <Text style={[styles.summaryValue, { color: colors.text.primary }]}>
                    {formatAmount(totals.vatAmount)}
                  </Text>
                </View>
              )}

              <View style={[styles.summaryRow, styles.totalRow, { borderTopWidth: 1, borderTopColor: colors.border.light, paddingTop: spacing.sm }]}>
                <Text style={[
                  styles.totalLabel,
                  {
                    fontSize: typography.fontSize.lg,
                    fontWeight: typography.fontWeight.bold,
                    color: colors.text.primary,
                  }
                ]}>
                  Total
                </Text>
                <Text style={[
                  styles.totalValue,
                  {
                    fontSize: typography.fontSize.lg,
                    fontWeight: typography.fontWeight.bold,
                    color: colors.primary.main,
                  }
                ]}>
                  {formatAmount(totals.totalAmount)}
                </Text>
              </View>
            </View>

            <View style={{ paddingBottom: spacing.xl * 2 }} />
          </View>
        </ScrollView>

        {/* Action Buttons */}
        <View style={[
          styles.actionButtonsContainer,
          {
            backgroundColor: colors.background.primary,
            borderTopWidth: 1,
            borderTopColor: colors.border.light,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            gap: spacing.sm,
          }
        ]}>
          <TouchableOpacity
            onPress={handleSaveAndSend}
            disabled={loading}
            style={[
              styles.primaryActionButton,
              {
                backgroundColor: colors.primary.main,
                borderRadius: borderRadius.md,
                paddingVertical: spacing.md,
                alignItems: 'center',
              }
            ]}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.text.inverse} />
            ) : (
              <View style={styles.buttonContent}>
                <Ionicons name="send-outline" size={20} color={colors.text.inverse} />
                <Text style={[
                  styles.primaryActionButtonText,
                  {
                    fontSize: typography.fontSize.md,
                    fontWeight: typography.fontWeight.semibold,
                    color: colors.text.inverse,
                    marginLeft: spacing.xs,
                  }
                ]}>
                  Save & Send
                </Text>
              </View>
            )}
          </TouchableOpacity>
          
          <TouchableOpacity
            onPress={handleSave}
            disabled={loading}
            style={[
              styles.secondaryActionButton,
              {
                backgroundColor: colors.background.secondary,
                borderRadius: borderRadius.md,
                paddingVertical: spacing.md,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: colors.border.light,
              }
            ]}
          >
            <View style={styles.buttonContent}>
              <Ionicons name="save-outline" size={20} color={colors.text.primary} />
              <Text style={[
                styles.secondaryActionButtonText,
                {
                  fontSize: typography.fontSize.md,
                  fontWeight: typography.fontWeight.medium,
                  color: colors.text.primary,
                  marginLeft: spacing.xs,
                }
              ]}>
                Save as Draft
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Customer Picker Modal */}
        <Modal
          visible={showCustomerPicker}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowCustomerPicker(false)}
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
              <TouchableOpacity onPress={() => setShowCustomerPicker(false)}>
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
                Select Customer
              </Text>
              <View style={{ width: 24 }} />
            </View>

            <FlatList
              data={customers}
              keyExtractor={(item) => item.id.toString()}
              style={styles.customersList}
              renderItem={({ item: customer }) => (
                <TouchableOpacity
                  style={[
                    styles.customerItem,
                    {
                      backgroundColor: selectedCustomer?.id === customer.id ? colors.primary.light : colors.background.card,
                      borderBottomColor: colors.border.light,
                      paddingVertical: spacing.md,
                      paddingHorizontal: spacing.lg,
                    }
                  ]}
                  onPress={() => {
                    setSelectedCustomer(customer);
                    setShowCustomerPicker(false);
                  }}
                >
                  <Text style={[
                    styles.customerName,
                    {
                      fontSize: typography.fontSize.base,
                      fontWeight: typography.fontWeight.medium,
                      color: colors.text.primary,
                    }
                  ]}>
                    {customer.name}
                  </Text>
                  {customer.company && (
                    <Text style={[
                      styles.customerCompany,
                      {
                        fontSize: typography.fontSize.sm,
                        color: colors.text.secondary,
                        marginTop: spacing.xs,
                      }
                    ]}>
                      {customer.company}
                    </Text>
                  )}
                  <Text style={[
                    styles.customerEmail,
                    {
                      fontSize: typography.fontSize.sm,
                      color: colors.text.secondary,
                      marginTop: spacing.xs,
                    }
                  ]}>
                    {customer.email}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </SafeAreaView>
        </Modal>

        {/* Item Picker Modal */}
        <Modal
          visible={showItemPicker}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowItemPicker(false)}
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
              <TouchableOpacity onPress={() => setShowItemPicker(false)}>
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
                Select Item
              </Text>
              <View style={{ width: 24 }} />
            </View>

            <FlatList
              data={items}
              keyExtractor={(item) => item.id.toString()}
              style={styles.itemsList}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.itemPickerItem,
                    {
                      backgroundColor: colors.background.card,
                      borderBottomColor: colors.border.light,
                      paddingVertical: spacing.md,
                      paddingHorizontal: spacing.lg,
                    }
                  ]}
                  onPress={() => addItem(item)}
                >
                  <View style={styles.itemPickerInfo}>
                    <Text style={[
                      styles.itemPickerName,
                      {
                        fontSize: typography.fontSize.base,
                        fontWeight: typography.fontWeight.medium,
                        color: colors.text.primary,
                      }
                    ]}>
                      {item.name}
                    </Text>
                    {item.sku && (
                      <Text style={[
                        styles.itemPickerSku,
                        {
                          fontSize: typography.fontSize.sm,
                          color: colors.text.secondary,
                          marginTop: spacing.xs,
                        }
                      ]}>
                        SKU: {item.sku}
                      </Text>
                    )}
                  </View>
                  <Text style={[
                    styles.itemPickerPrice,
                    {
                      fontSize: typography.fontSize.base,
                      fontWeight: typography.fontWeight.semibold,
                      color: colors.primary.main,
                    }
                  ]}>
                    {formatAmount(item.price)}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </SafeAreaView>
        </Modal>

        {/* Discount Type Picker Modal */}
        <Modal
          visible={showDiscountPicker}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowDiscountPicker(false)}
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
              <TouchableOpacity onPress={() => setShowDiscountPicker(false)}>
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
                Select Discount Type
              </Text>
              <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.discountTypesList}>
              {discountTypes.map((type) => (
                <TouchableOpacity
                  key={type.value}
                  style={[
                    styles.discountTypeItem,
                    {
                      backgroundColor: discountType === type.value ? colors.primary.light : colors.background.card,
                      borderBottomColor: colors.border.light,
                      paddingVertical: spacing.md,
                      paddingHorizontal: spacing.lg,
                    }
                  ]}
                  onPress={() => {
                    setDiscountType(type.value);
                    if (type.value === 'none') {
                      setDiscountValue('');
                    }
                    setShowDiscountPicker(false);
                  }}
                >
                  <Text style={[
                    styles.discountTypeText,
                    {
                      fontSize: typography.fontSize.base,
                      fontWeight: typography.fontWeight.medium,
                      color: colors.text.primary,
                    }
                  ]}>
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </SafeAreaView>
        </Modal>

        {/* Date Picker */}
        {showDatePicker && (
          <DateTimePicker
            value={dueDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            minimumDate={new Date()}
            onChange={(event, selectedDate) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (selectedDate) {
                setDueDate(selectedDate);
              }
            }}
          />
        )}

        {/* PDF Preview Modal */}
        <PDFPreviewModal
          visible={showPDFPreview}
          pdfUri={pdfUri}
          onClose={() => {
            setShowPDFPreview(false);
            setPdfUri(null);
          }}
        />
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
  saveButton: {},
  saveButtonText: {},
  content: {
    flex: 1,
  },
  form: {},
  section: {},
  sectionTitle: {},
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addItemButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addItemText: {},
  customerPicker: {},
  customerText: {},
  errorText: {
    fontSize: 12,
  },
  invoiceItem: {},
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemName: {},
  itemSku: {},
  itemDetails: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  itemQuantity: {
    flex: 1,
  },
  itemPrice: {
    flex: 2,
  },
  itemTotal: {
    flex: 1,
  },
  itemLabel: {},
  quantityInput: {
    marginBottom: 0,
  },
  priceInput: {
    marginBottom: 0,
  },
  itemTotalText: {},
  discountPicker: {},
  discountText: {},
  summarySection: {},
  summaryTitle: {},
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {},
  summaryValue: {},
  totalRow: {
    marginBottom: 0,
  },
  totalLabel: {},
  totalValue: {},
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
  customersList: {
    flex: 1,
  },
  customerItem: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  customerName: {},
  customerCompany: {},
  customerEmail: {},
  itemsList: {
    flex: 1,
  },
  itemPickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  itemPickerInfo: {
    flex: 1,
  },
  itemPickerName: {},
  itemPickerSku: {},
  itemPickerPrice: {},
  discountTypesList: {
    flex: 1,
  },
  discountTypeItem: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  discountTypeText: {},
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonsContainer: {
    flexDirection: 'column',
  },
  primaryActionButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  primaryActionButtonText: {},
  secondaryActionButtonText: {},
});

export default CreateAdvancedInvoiceModal; 