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
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { quotationsService, customersService, itemsService } from '../services/dataServices';
import { useCurrencyFormat } from '../hooks/useCurrencyFormat';
import Button from './Button';
import Input from './Input';

const CreateAdvancedQuotationModal = ({ visible, onClose, onQuotationSaved, editingQuotation = null }) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  const { user } = useAuth();
  const { formatAmount } = useCurrencyFormat();

  // Form state
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [description, setDescription] = useState('');
  const [expiryDate, setExpiryDate] = useState(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)); // 30 days from now
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [notes, setNotes] = useState('');
  
  // Line items
  const [quotationItems, setQuotationItems] = useState([]);
  
  // Discount state
  const [discountType, setDiscountType] = useState('none'); // 'none', 'percentage', 'amount'
  const [discountValue, setDiscountValue] = useState('');
  
  // VAT state
  const [includeVAT, setIncludeVAT] = useState(false);
  const [vatRate, setVatRate] = useState('15'); // Default VAT rate
  
  // Modal states
  const [showCustomerPicker, setShowCustomerPicker] = useState(false);
  const [showItemPicker, setShowItemPicker] = useState(false);
  const [showDiscountPicker, setShowDiscountPicker] = useState(false);
  
  // Form validation
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (visible) {
      loadData();
      if (editingQuotation) {
        populateForm();
      } else {
        resetForm();
      }
    }
  }, [visible, editingQuotation]);

  const loadData = async () => {
    try {
      const [customersResult, itemsResult] = await Promise.all([
        customersService.getAll(),
        itemsService.getAll()
      ]);
      
      if (customersResult.error) {
        console.error('Error loading customers:', customersResult.error);
      } else {
        setCustomers(customersResult.data || []);
      }
      
      if (itemsResult.error) {
        console.error('Error loading items:', itemsResult.error);
      } else {
        setItems(itemsResult.data || []);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const populateForm = async () => {
    if (editingQuotation) {
      // Find customer
      const customer = customers.find(c => c.id === editingQuotation.customer_id);
      setSelectedCustomer(customer);
      
      setDescription(editingQuotation.description || '');
      setNotes(editingQuotation.notes || '');
      
      // Set expiry date
      if (editingQuotation.expiry_date) {
        setExpiryDate(new Date(editingQuotation.expiry_date));
      }
      
      // Set discount
      setDiscountType(editingQuotation.discount_type || 'none');
      setDiscountValue(editingQuotation.discount_value?.toString() || '');
      
      // Set VAT
      setIncludeVAT(editingQuotation.vat_rate > 0);
      setVatRate(editingQuotation.vat_rate?.toString() || '15');
      
      // Load quotation items
      try {
        const { data: quotationItemsData } = await quotationsService.getItems(editingQuotation.id);
        if (quotationItemsData) {
          const formattedItems = quotationItemsData.map(item => ({
            id: item.item_id || `temp_${Date.now()}_${Math.random()}`,
            item_id: item.item_id,
            item_name: item.item_name || item.description,
            item_sku: item.item_sku || '',
            item_unit: item.item_unit || 'Each',
            quantity: item.quantity,
            unit_price: item.unit_price,
            total_price: item.total_price || (item.quantity * item.unit_price)
          }));
          setQuotationItems(formattedItems);
        }
      } catch (error) {
        console.error('Error loading quotation items:', error);
      }
    }
  };

  const resetForm = () => {
    setSelectedCustomer(null);
    setDescription('');
    setExpiryDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
    setNotes('');
    setQuotationItems([]);
    setDiscountType('none');
    setDiscountValue('');
    setIncludeVAT(false);
    setVatRate('15');
    setErrors({});
  };

  // Calculate totals
  const calculateTotals = () => {
    const subtotalBeforeDiscount = quotationItems.reduce((sum, item) => {
      return sum + (parseFloat(item.total_price) || 0);
    }, 0);

    let discountAmount = 0;
    if (discountType === 'percentage' && discountValue) {
      discountAmount = (subtotalBeforeDiscount * parseFloat(discountValue)) / 100;
    } else if (discountType === 'amount' && discountValue) {
      discountAmount = parseFloat(discountValue) || 0;
    }

    const subtotalAfterDiscount = subtotalBeforeDiscount - discountAmount;

    let vatAmount = 0;
    if (includeVAT && vatRate) {
      vatAmount = (subtotalAfterDiscount * parseFloat(vatRate)) / 100;
    }

    const totalAmount = subtotalAfterDiscount + vatAmount;

    return {
      subtotalBeforeDiscount,
      discountAmount,
      subtotalAfterDiscount,
      vatAmount,
      totalAmount
    };
  };

  const totals = calculateTotals();

  const validateForm = () => {
    const newErrors = {};

    if (!selectedCustomer) {
      newErrors.customer = 'Please select a customer';
    }

    if (!description.trim()) {
      newErrors.description = 'Please enter a quotation description';
    }

    if (quotationItems.length === 0) {
      newErrors.items = 'Please add at least one item';
    }

    // Validate discount
    if (discountType !== 'none' && (!discountValue || parseFloat(discountValue) <= 0)) {
      newErrors.discount = 'Please enter a valid discount value';
    }

    if (discountType === 'percentage' && parseFloat(discountValue) > 100) {
      newErrors.discount = 'Discount percentage cannot exceed 100%';
    }

    // Validate VAT rate
    if (includeVAT && (!vatRate || parseFloat(vatRate) <= 0)) {
      newErrors.vat = 'Please enter a valid VAT rate';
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

      const quotationData = {
        customer_id: selectedCustomer.id,
        description: description.trim(),
        expiry_date: expiryDate.toISOString().split('T')[0],
        subtotal_before_discount: totals.subtotalBeforeDiscount,
        discount_type: discountType,
        discount_value: discountType !== 'none' ? parseFloat(discountValue) : 0,
        discount_amount: totals.discountAmount,
        vat_rate: includeVAT ? parseFloat(vatRate) : 0,
        vat_amount: totals.vatAmount,
        subtotal: totals.subtotalAfterDiscount,
        tax_amount: totals.vatAmount,
        total_amount: totals.totalAmount,
        notes: notes.trim() || null,
        status: editingQuotation ? editingQuotation.status : 'draft',
        quotation_items: quotationItems.map(item => ({
          item_id: item.item_id,
          item_name: item.item_name,
          item_sku: item.item_sku,
          item_unit: item.item_unit,
          description: item.item_name,
          quantity: parseFloat(item.quantity),
          unit_price: parseFloat(item.unit_price),
          total_price: parseFloat(item.total_price)
        }))
      };

      let result;
      if (editingQuotation) {
        result = await quotationsService.update(editingQuotation.id, quotationData);
      } else {
        result = await quotationsService.create(quotationData);
      }

      if (result.error) {
        Alert.alert('Error', `Failed to ${editingQuotation ? 'update' : 'create'} quotation`);
        return;
      }

      Alert.alert(
        'Success',
        `Quotation ${editingQuotation ? 'updated' : 'created'} successfully!`,
        [{ text: 'OK', onPress: () => {
          onQuotationSaved();
          onClose();
        }}]
      );

    } catch (error) {
      console.error('Error saving quotation:', error);
      Alert.alert('Error', `Failed to ${editingQuotation ? 'update' : 'create'} quotation`);
    } finally {
      setLoading(false);
    }
  };

  const addItem = (selectedItem) => {
    const newItem = {
      id: `temp_${Date.now()}_${Math.random()}`,
      item_id: selectedItem.id,
      item_name: selectedItem.name,
      item_sku: selectedItem.sku || '',
      item_unit: selectedItem.unit || 'Each',
      quantity: 1,
      unit_price: selectedItem.price || 0,
      total_price: selectedItem.price || 0
    };
    setQuotationItems([...quotationItems, newItem]);
    setShowItemPicker(false);
  };

  const updateItemQuantity = (itemId, quantity) => {
    const updatedItems = quotationItems.map(item => {
      if (item.id === itemId) {
        const newQuantity = parseFloat(quantity) || 0;
        return {
          ...item,
          quantity: newQuantity,
          total_price: newQuantity * parseFloat(item.unit_price)
        };
      }
      return item;
    });
    setQuotationItems(updatedItems);
  };

  const updateItemPrice = (itemId, price) => {
    const updatedItems = quotationItems.map(item => {
      if (item.id === itemId) {
        const newPrice = parseFloat(price) || 0;
        return {
          ...item,
          unit_price: newPrice,
          total_price: parseFloat(item.quantity) * newPrice
        };
      }
      return item;
    });
    setQuotationItems(updatedItems);
  };

  const removeItem = (itemId) => {
    setQuotationItems(quotationItems.filter(item => item.id !== itemId));
  };

  const formatCustomerDisplay = (customer) => {
    if (!customer) return '';
    return `${customer.name}${customer.company ? ` (${customer.company})` : ''}`;
  };

  const onDateChange = (event, selectedDate) => {
    const currentDate = selectedDate || expiryDate;
    setShowDatePicker(Platform.OS === 'ios');
    setExpiryDate(currentDate);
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
            {editingQuotation ? 'Edit Quotation' : 'Create Quotation'}
          </Text>
          
          <TouchableOpacity
            onPress={handleSave}
            disabled={loading}
            style={[
              styles.saveButton,
              {
                backgroundColor: colors.primary.main,
                borderRadius: borderRadius.md,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
              }
            ]}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.text.inverse} />
            ) : (
              <Text style={[
                styles.saveButtonText,
                {
                  fontSize: typography.fontSize.sm,
                  fontWeight: typography.fontWeight.semibold,
                  color: colors.text.inverse,
                }
              ]}>
                Save
              </Text>
            )}
          </TouchableOpacity>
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
                  {selectedCustomer ? formatCustomerDisplay(selectedCustomer) : 'Select a customer'}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.text.secondary} />
              </TouchableOpacity>

              {errors.customer && (
                <Text style={[styles.errorText, { color: colors.status.error, marginTop: spacing.xs }]}>
                  {errors.customer}
                </Text>
              )}
            </View>

            {/* Quotation Description */}
            <View style={[styles.section, { marginTop: spacing.lg }]}>
              <Input
                label="Quotation Description *"
                value={description}
                onChangeText={setDescription}
                placeholder="Brief description of this quotation..."
                error={errors.description}
                multiline
                numberOfLines={2}
              />
            </View>

            {/* Expiry Date */}
            <View style={[styles.section, { marginTop: spacing.lg }]}>
              <Text style={[
                styles.inputLabel,
                {
                  fontSize: typography.fontSize.sm,
                  fontWeight: typography.fontWeight.medium,
                  color: colors.text.primary,
                  marginBottom: spacing.sm,
                }
              ]}>
                Expiry Date *
              </Text>

              <TouchableOpacity
                style={[
                  styles.dateButton,
                  {
                    backgroundColor: colors.background.surface,
                    borderColor: colors.border.light,
                    borderWidth: 1,
                    borderRadius: borderRadius.lg,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.md,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }
                ]}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={[
                  styles.dateText,
                  {
                    fontSize: typography.fontSize.base,
                    color: colors.text.primary,
                  }
                ]}>
                  {expiryDate.toLocaleDateString()}
                </Text>
                <Ionicons name="calendar-outline" size={20} color={colors.text.secondary} />
              </TouchableOpacity>

              {showDatePicker && (
                <DateTimePicker
                  testID="dateTimePicker"
                  value={expiryDate}
                  mode="date"
                  is24Hour={true}
                  display="default"
                  onChange={onDateChange}
                  minimumDate={new Date()}
                />
              )}
            </View>

            {/* Line Items */}
            <View style={[styles.section, { marginTop: spacing.lg }]}>
              <View style={[styles.sectionHeader, { marginBottom: spacing.md }]}>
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
                  style={[
                    styles.addButton,
                    {
                      backgroundColor: colors.primary.main,
                      borderRadius: borderRadius.md,
                      paddingHorizontal: spacing.sm,
                      paddingVertical: spacing.xs,
                    }
                  ]}
                  onPress={() => setShowItemPicker(true)}
                >
                  <Ionicons name="add" size={16} color={colors.text.inverse} />
                  <Text style={[
                    styles.addButtonText,
                    {
                      fontSize: typography.fontSize.xs,
                      fontWeight: typography.fontWeight.semibold,
                      color: colors.text.inverse,
                      marginLeft: spacing.xs,
                    }
                  ]}>
                    Add Item
                  </Text>
                </TouchableOpacity>
              </View>

              {quotationItems.map((item, index) => (
                <View
                  key={item.id}
                  style={[
                    styles.itemCard,
                    {
                      backgroundColor: colors.background.card,
                      borderRadius: borderRadius.lg,
                      padding: spacing.md,
                      marginBottom: spacing.sm,
                      ...shadows.sm,
                    }
                  ]}
                >
                  <View style={[styles.itemHeader, { marginBottom: spacing.sm }]}>
                    <View style={styles.itemInfo}>
                      <Text style={[
                        styles.itemName,
                        {
                          fontSize: typography.fontSize.base,
                          fontWeight: typography.fontWeight.medium,
                          color: colors.text.primary,
                        }
                      ]}>
                        {item.item_name}
                      </Text>
                      {item.item_sku && (
                        <Text style={[
                          styles.itemSku,
                          {
                            fontSize: typography.fontSize.xs,
                            color: colors.text.secondary,
                            marginTop: spacing.xs,
                          }
                        ]}>
                          SKU: {item.item_sku}
                        </Text>
                      )}
                    </View>
                    <TouchableOpacity
                      onPress={() => removeItem(item.id)}
                      style={[styles.removeButton, { padding: spacing.xs }]}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.status.error} />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.itemInputs}>
                    <View style={[styles.inputGroup, { flex: 1, marginRight: spacing.sm }]}>
                      <Text style={[
                        styles.inputLabel,
                        {
                          fontSize: typography.fontSize.xs,
                          color: colors.text.secondary,
                          marginBottom: spacing.xs,
                        }
                      ]}>
                        Quantity
                      </Text>
                      <Input
                        value={item.quantity.toString()}
                        onChangeText={(value) => updateItemQuantity(item.id, value)}
                        keyboardType="numeric"
                        placeholder="1"
                      />
                    </View>

                    <View style={[styles.inputGroup, { flex: 1, marginRight: spacing.sm }]}>
                      <Text style={[
                        styles.inputLabel,
                        {
                          fontSize: typography.fontSize.xs,
                          color: colors.text.secondary,
                          marginBottom: spacing.xs,
                        }
                      ]}>
                        Unit Price
                      </Text>
                      <Input
                        value={item.unit_price.toString()}
                        onChangeText={(value) => updateItemPrice(item.id, value)}
                        keyboardType="numeric"
                        placeholder="0.00"
                      />
                    </View>

                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={[
                        styles.inputLabel,
                        {
                          fontSize: typography.fontSize.xs,
                          color: colors.text.secondary,
                          marginBottom: spacing.xs,
                        }
                      ]}>
                        Total
                      </Text>
                      <Text style={[
                        styles.itemTotal,
                        {
                          fontSize: typography.fontSize.base,
                          fontWeight: typography.fontWeight.semibold,
                          color: colors.text.primary,
                          textAlign: 'center',
                          paddingVertical: spacing.sm,
                        }
                      ]}>
                        {formatAmount(item.total_price)}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}

              {errors.items && (
                <Text style={[styles.errorText, { color: colors.status.error, marginTop: spacing.xs }]}>
                  {errors.items}
                </Text>
              )}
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
                    borderColor: errors.discount ? colors.status.error : colors.border.light,
                    borderWidth: 1,
                    borderRadius: borderRadius.lg,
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
                  {discountType === 'none' ? 'No Discount' : 
                   discountType === 'percentage' ? 'Percentage Discount' : 'Fixed Amount Discount'}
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
              <View style={[styles.vatHeader, { marginBottom: spacing.md }]}>
                <Text style={[
                  styles.sectionTitle,
                  {
                    fontSize: typography.fontSize.base,
                    fontWeight: typography.fontWeight.semibold,
                    color: colors.text.primary,
                  }
                ]}>
                  VAT (Optional)
                </Text>
                <TouchableOpacity
                  style={[
                    styles.vatToggle,
                    {
                      backgroundColor: includeVAT ? colors.primary.main : colors.background.surface,
                      borderColor: colors.border.light,
                      borderWidth: 1,
                      borderRadius: borderRadius.md,
                      paddingHorizontal: spacing.sm,
                      paddingVertical: spacing.xs,
                    }
                  ]}
                  onPress={() => setIncludeVAT(!includeVAT)}
                >
                  <Text style={[
                    styles.vatToggleText,
                    {
                      fontSize: typography.fontSize.xs,
                      fontWeight: typography.fontWeight.semibold,
                      color: includeVAT ? colors.text.inverse : colors.text.primary,
                    }
                  ]}>
                    {includeVAT ? 'Enabled' : 'Disabled'}
                  </Text>
                </TouchableOpacity>
              </View>

              {includeVAT && (
                <Input
                  label="VAT Rate (%)"
                  value={vatRate}
                  onChangeText={setVatRate}
                  placeholder="15"
                  keyboardType="numeric"
                  error={errors.vat}
                />
              )}
            </View>

            {/* Notes */}
            <View style={[styles.section, { marginTop: spacing.lg }]}>
              <Input
                label="Notes (Optional)"
                value={notes}
                onChangeText={setNotes}
                placeholder="Additional notes about this quotation..."
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Financial Summary */}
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
                Summary
              </Text>

              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>Subtotal:</Text>
                <Text style={[styles.summaryValue, { color: colors.text.primary }]}>
                  {formatAmount(totals.subtotalBeforeDiscount)}
                </Text>
              </View>

              {discountType !== 'none' && (
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>
                    Discount ({discountType === 'percentage' ? `${discountValue}%` : 'Fixed'}):
                  </Text>
                  <Text style={[styles.summaryValue, { color: colors.status.error }]}>
                    -{formatAmount(totals.discountAmount)}
                  </Text>
                </View>
              )}

              {includeVAT && (
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>
                    VAT ({vatRate}%):
                  </Text>
                  <Text style={[styles.summaryValue, { color: colors.text.primary }]}>
                    {formatAmount(totals.vatAmount)}
                  </Text>
                </View>
              )}

              <View style={[
                styles.summaryRow,
                {
                  borderTopWidth: 1,
                  borderTopColor: colors.border.light,
                  paddingTop: spacing.sm,
                  marginTop: spacing.sm,
                }
              ]}>
                <Text style={[
                  styles.summaryLabel,
                  {
                    fontSize: typography.fontSize.base,
                    fontWeight: typography.fontWeight.semibold,
                    color: colors.text.primary,
                  }
                ]}>
                  Total:
                </Text>
                <Text style={[
                  styles.summaryValue,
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

            <ScrollView style={styles.customersList}>
              {customers.map((customer) => (
                <TouchableOpacity
                  key={customer.id}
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
              ))}
            </ScrollView>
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

            <ScrollView style={styles.itemsList}>
              {items.map((item) => (
                <TouchableOpacity
                  key={item.id}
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
                    {item.description && (
                      <Text style={[
                        styles.itemPickerDescription,
                        {
                          fontSize: typography.fontSize.sm,
                          color: colors.text.secondary,
                          marginTop: spacing.xs,
                        }
                      ]}>
                        {item.description}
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
                    {formatAmount(item.price || 0)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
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
                Discount Type
              </Text>
              <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.discountList}>
              {[
                { value: 'none', label: 'No Discount' },
                { value: 'percentage', label: 'Percentage Discount' },
                { value: 'amount', label: 'Fixed Amount Discount' }
              ].map((discount) => (
                <TouchableOpacity
                  key={discount.value}
                  style={[
                    styles.discountItem,
                    {
                      backgroundColor: discountType === discount.value ? colors.primary.light : colors.background.card,
                      borderBottomColor: colors.border.light,
                      paddingVertical: spacing.md,
                      paddingHorizontal: spacing.lg,
                    }
                  ]}
                  onPress={() => {
                    setDiscountType(discount.value);
                    if (discount.value === 'none') {
                      setDiscountValue('');
                    }
                    setShowDiscountPicker(false);
                  }}
                >
                  <Text style={[
                    styles.discountItemText,
                    {
                      fontSize: typography.fontSize.base,
                      fontWeight: typography.fontWeight.medium,
                      color: colors.text.primary,
                    }
                  ]}>
                    {discount.label}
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
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButtonText: {},
  customerPicker: {},
  customerText: {},
  inputLabel: {},
  dateButton: {},
  dateText: {},
  itemCard: {},
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {},
  itemSku: {},
  removeButton: {},
  itemInputs: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  inputGroup: {},
  itemTotal: {},
  discountPicker: {},
  discountText: {},
  vatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vatToggle: {},
  vatToggleText: {},
  summarySection: {},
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
  errorText: {
    fontSize: 12,
  },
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
  itemPickerDescription: {},
  itemPickerPrice: {},
  discountList: {
    flex: 1,
  },
  discountItem: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  discountItemText: {},
});

export default CreateAdvancedQuotationModal; 