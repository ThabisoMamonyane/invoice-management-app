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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { itemsService } from '../services/dataServices';
import Button from './Button';
import Input from './Input';

const CreateItemModal = ({ visible, onClose, onItemSaved, editingItem = null }) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  const { user } = useAuth();

  // Form state
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const [cost, setCost] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('');
  const [minStock, setMinStock] = useState('');
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showUnitPicker, setShowUnitPicker] = useState(false);

  // Form validation
  const [errors, setErrors] = useState({});

  // Categories for products/services
  const categories = [
    'Product',
    'Service',
    'Digital Product',
    'Subscription',
    'Consultation',
    'Hardware',
    'Software',
    'Training',
    'Support',
    'Other'
  ];

  // Units of measurement
  const units = [
    'Each',
    'Hour',
    'Day',
    'Week',
    'Month',
    'Year',
    'Kg',
    'Lbs',
    'Meter',
    'Feet',
    'Liter',
    'Gallon',
    'Piece',
    'Box',
    'Package'
  ];

  useEffect(() => {
    if (visible) {
      if (editingItem) {
        populateForm();
      } else {
        resetForm();
      }
    }
  }, [visible, editingItem]);

  const populateForm = () => {
    if (editingItem) {
      setName(editingItem.name || '');
      setDescription(editingItem.description || '');
      setSku(editingItem.sku || '');
      setCategory(editingItem.category || '');
      setPrice(editingItem.price?.toString() || '');
      setCost(editingItem.cost?.toString() || '');
      setQuantity(editingItem.quantity?.toString() || '');
      setUnit(editingItem.unit || '');
      setMinStock(editingItem.min_stock?.toString() || '');
    }
  };

  const resetForm = () => {
    setName('');
    setDescription('');
    setSku('');
    setCategory('');
    setPrice('');
    setCost('');
    setQuantity('');
    setUnit('Each');
    setMinStock('');
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};

    if (!name.trim()) {
      newErrors.name = 'Item name is required';
    }

    if (!price || parseFloat(price) < 0) {
      newErrors.price = 'Please enter a valid price';
    }

    if (cost && parseFloat(cost) < 0) {
      newErrors.cost = 'Cost cannot be negative';
    }

    if (quantity && parseFloat(quantity) < 0) {
      newErrors.quantity = 'Quantity cannot be negative';
    }

    if (minStock && parseFloat(minStock) < 0) {
      newErrors.minStock = 'Minimum stock cannot be negative';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const generateSKU = () => {
    if (!sku && name) {
      // Generate SKU from name (first 3 letters + random numbers)
      const prefix = name.replace(/[^a-zA-Z]/g, '').substring(0, 3).toUpperCase();
      const suffix = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
      setSku(`${prefix}${suffix}`);
    }
  };

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);

      const itemData = {
        name: name.trim(),
        description: description.trim() || null,
        sku: sku.trim() || null,
        category: category || null,
        price: parseFloat(price),
        cost: cost ? parseFloat(cost) : null,
        quantity: quantity ? parseFloat(quantity) : 0,
        unit: unit || 'Each',
        min_stock: minStock ? parseFloat(minStock) : null,
      };

      let result;
      if (editingItem) {
        result = await itemsService.update(editingItem.id, itemData);
      } else {
        result = await itemsService.create(itemData);
      }

      if (result.error) {
        Alert.alert('Error', `Failed to ${editingItem ? 'update' : 'create'} item`);
        return;
      }

      Alert.alert(
        'Success',
        `Item ${editingItem ? 'updated' : 'created'} successfully!`,
        [{ text: 'OK', onPress: () => {
          onItemSaved();
          onClose();
        }}]
      );

    } catch (error) {
      console.error('Error saving item:', error);
      Alert.alert('Error', `Failed to ${editingItem ? 'update' : 'create'} item`);
    } finally {
      setLoading(false);
    }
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
            {editingItem ? 'Edit Item' : 'Add New Item'}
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
            
            {/* Basic Information */}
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
                Basic Information
              </Text>

              <Input
                label="Item Name *"
                value={name}
                onChangeText={setName}
                placeholder="Enter item name"
                error={errors.name}
                leftIcon="cube-outline"
                onBlur={generateSKU}
              />

              <Input
                label="Description"
                value={description}
                onChangeText={setDescription}
                placeholder="Brief description of the item"
                multiline
                numberOfLines={3}
                leftIcon="document-text-outline"
              />

              <Input
                label="SKU / Product Code"
                value={sku}
                onChangeText={setSku}
                placeholder="Auto-generated or enter custom"
                leftIcon="barcode-outline"
              />

              {/* Category Selection */}
              <TouchableOpacity
                style={[
                  styles.picker,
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
                    marginBottom: spacing.md,
                  }
                ]}
                onPress={() => setShowCategoryPicker(true)}
              >
                <View style={styles.pickerContent}>
                  <Ionicons name="grid-outline" size={20} color={colors.text.secondary} style={{ marginRight: spacing.sm }} />
                  <Text style={[
                    styles.pickerText,
                    {
                      fontSize: typography.fontSize.base,
                      color: category ? colors.text.primary : colors.text.disabled,
                    }
                  ]}>
                    {category || 'Select category'}
                  </Text>
                </View>
                <Ionicons name="chevron-down" size={20} color={colors.text.secondary} />
              </TouchableOpacity>
            </View>

            {/* Pricing Information */}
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
                Pricing Information
              </Text>

              <Input
                label="Selling Price *"
                value={price}
                onChangeText={setPrice}
                placeholder="0.00"
                keyboardType="numeric"
                error={errors.price}
                leftIcon="cash-outline"
              />

              <Input
                label="Cost Price"
                value={cost}
                onChangeText={setCost}
                placeholder="0.00"
                keyboardType="numeric"
                error={errors.cost}
                leftIcon="receipt-outline"
              />
            </View>

            {/* Inventory Information */}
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
                Inventory Information
              </Text>

              <Input
                label="Current Quantity"
                value={quantity}
                onChangeText={setQuantity}
                placeholder="0"
                keyboardType="numeric"
                error={errors.quantity}
                leftIcon="cube-outline"
              />

              {/* Unit Selection */}
              <TouchableOpacity
                style={[
                  styles.picker,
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
                    marginBottom: spacing.md,
                  }
                ]}
                onPress={() => setShowUnitPicker(true)}
              >
                <View style={styles.pickerContent}>
                  <Ionicons name="scale-outline" size={20} color={colors.text.secondary} style={{ marginRight: spacing.sm }} />
                  <Text style={[
                    styles.pickerText,
                    {
                      fontSize: typography.fontSize.base,
                      color: unit ? colors.text.primary : colors.text.disabled,
                    }
                  ]}>
                    {unit || 'Select unit'}
                  </Text>
                </View>
                <Ionicons name="chevron-down" size={20} color={colors.text.secondary} />
              </TouchableOpacity>

              <Input
                label="Minimum Stock Level"
                value={minStock}
                onChangeText={setMinStock}
                placeholder="0"
                keyboardType="numeric"
                error={errors.minStock}
                leftIcon="alert-circle-outline"
              />
            </View>

            <View style={{ paddingBottom: spacing.xl * 2 }} />
          </View>
        </ScrollView>

        {/* Category Picker Modal */}
        <Modal
          visible={showCategoryPicker}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowCategoryPicker(false)}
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
              <TouchableOpacity onPress={() => setShowCategoryPicker(false)}>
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
                Select Category
              </Text>
              <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.optionsList}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.optionItem,
                    {
                      backgroundColor: category === cat ? colors.primary.light : colors.background.card,
                      borderBottomColor: colors.border.light,
                      paddingVertical: spacing.md,
                      paddingHorizontal: spacing.lg,
                    }
                  ]}
                  onPress={() => {
                    setCategory(cat);
                    setShowCategoryPicker(false);
                  }}
                >
                  <Text style={[
                    styles.optionText,
                    {
                      fontSize: typography.fontSize.base,
                      fontWeight: typography.fontWeight.medium,
                      color: colors.text.primary,
                    }
                  ]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </SafeAreaView>
        </Modal>

        {/* Unit Picker Modal */}
        <Modal
          visible={showUnitPicker}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowUnitPicker(false)}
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
              <TouchableOpacity onPress={() => setShowUnitPicker(false)}>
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
                Select Unit
              </Text>
              <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.optionsList}>
              {units.map((unitOption) => (
                <TouchableOpacity
                  key={unitOption}
                  style={[
                    styles.optionItem,
                    {
                      backgroundColor: unit === unitOption ? colors.primary.light : colors.background.card,
                      borderBottomColor: colors.border.light,
                      paddingVertical: spacing.md,
                      paddingHorizontal: spacing.lg,
                    }
                  ]}
                  onPress={() => {
                    setUnit(unitOption);
                    setShowUnitPicker(false);
                  }}
                >
                  <Text style={[
                    styles.optionText,
                    {
                      fontSize: typography.fontSize.base,
                      fontWeight: typography.fontWeight.medium,
                      color: colors.text.primary,
                    }
                  ]}>
                    {unitOption}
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
  picker: {},
  pickerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  pickerText: {},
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
  optionsList: {
    flex: 1,
  },
  optionItem: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  optionText: {},
});

export default CreateItemModal; 