import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Alert, FlatList, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useCurrencyFormat } from '../hooks/useCurrencyFormat';
import { itemsService } from '../services/dataServices';
import CreateItemModal from '../components/CreateItemModal';
import Button from '../components/Button';

const ItemsScreen = ({ navigation }) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  
  // Function to get responsive font size based on text length
  const getResponsiveFontSize = (text, baseSize) => {
    const textLength = text.toString().length;
    if (textLength > 8) return baseSize * 0.8;
    if (textLength > 6) return baseSize * 0.9;
    return baseSize;
  };
  const { user } = useAuth();
  const { formatAmount } = useCurrencyFormat();
  const [filterCategory, setFilterCategory] = useState('All');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = async () => {
    try {
      setLoading(true);
      const { data, error } = await itemsService.getAll();
      
      if (error) {
        Alert.alert('Error', 'Failed to load items');
        return;
      }

      setItems(data || []);

    } catch (error) {
      console.error('Error loading items:', error);
      Alert.alert('Error', 'Failed to load items');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadItems();
  };

  // Get unique categories from items
  const getCategories = () => {
    const categories = ['All'];
    const uniqueCategories = [...new Set(items.map(item => item.category).filter(Boolean))];
    return [...categories, ...uniqueCategories.sort()];
  };

  const categories = getCategories();

  const getStockStatus = (item) => {
    const quantity = parseFloat(item.quantity || 0);
    const minStock = parseFloat(item.min_stock || 0);

    if (item.category === 'Service' || item.category === 'Consultation') {
      return 'Service';
    }
    if (quantity === 0) return 'Out of Stock';
    if (minStock > 0 && quantity <= minStock) return 'Low Stock';
    return 'In Stock';
  };

  const getStockColor = (item) => {
    const status = getStockStatus(item);
    switch (status) {
      case 'Service':
        return colors.status.info;
      case 'Out of Stock':
        return colors.status.error;
      case 'Low Stock':
        return colors.status.warning;
      default:
        return colors.status.success;
    }
  };

  const getFilteredItems = () => {
    if (filterCategory === 'All') {
      return items;
    }
    return items.filter(item => item.category === filterCategory);
  };

  const filteredItems = getFilteredItems();

  const handleCreateItem = () => {
    setEditingItem(null);
    setShowCreateModal(true);
  };

  const handleEditItem = (item) => {
    setEditingItem(item);
    setShowCreateModal(true);
  };

  const handleDeleteItem = async (itemId) => {
    Alert.alert(
      'Delete Item',
      'Are you sure you want to delete this item?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await itemsService.delete(itemId);
              if (error) {
                Alert.alert('Error', 'Failed to delete item');
              } else {
                loadItems();
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete item');
            }
          }
        }
      ]
    );
  };

  const handleItemSaved = () => {
    loadItems();
  };

  const handleItemPress = (item) => {
    const actions = [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Edit Item', onPress: () => handleEditItem(item) },
      { text: 'Adjust Stock', onPress: () => handleAdjustStock(item) },
    ];

    Alert.alert('Item Actions', `What would you like to do with ${item.name}?`, actions);
  };

  const handleAdjustStock = (item) => {
    if (item.category === 'Service' || item.category === 'Consultation') {
      Alert.alert('Info', 'Services do not have stock quantities.');
      return;
    }

    Alert.prompt(
      'Adjust Stock',
      `Current quantity: ${item.quantity || 0} ${item.unit || 'units'}\nEnter new quantity:`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Update',
          onPress: async (newQuantity) => {
            if (newQuantity && !isNaN(parseFloat(newQuantity))) {
              try {
                const { error } = await itemsService.update(item.id, { 
                  quantity: parseFloat(newQuantity) 
                });
                if (error) {
                  Alert.alert('Error', 'Failed to update stock');
                } else {
                  Alert.alert('Success', 'Stock updated successfully!');
                  loadItems();
                }
              } catch (error) {
                Alert.alert('Error', 'Failed to update stock');
              }
            }
          }
        }
      ],
      'plain-text',
      item.quantity?.toString() || '0'
    );
  };

  // Calculate stats
  const totalItems = items.length;
  const totalValue = items.reduce((sum, item) => {
    const quantity = parseFloat(item.quantity || 0);
    const price = parseFloat(item.price || 0);
    return sum + (quantity * price);
  }, 0);
  const lowStockItems = items.filter(item => {
    const quantity = parseFloat(item.quantity || 0);
    const minStock = parseFloat(item.min_stock || 0);
    return minStock > 0 && quantity <= minStock && quantity > 0;
  }).length;
  const outOfStockItems = items.filter(item => parseFloat(item.quantity || 0) === 0).length;

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
        <View style={[styles.loadingContainer]}>
          <Text style={[styles.loadingText, { color: colors.text.primary }]}>Loading Items...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={[styles.header, { paddingHorizontal: spacing.lg, paddingVertical: spacing.md }]}>
          <Text style={[
            styles.headerTitle,
            {
              fontSize: typography.textStyles.header.fontSize,
              fontWeight: typography.textStyles.header.fontWeight,
              color: colors.text.primary,
            }
          ]}>
            Items & Inventory
          </Text>
          <TouchableOpacity onPress={handleCreateItem}>
            <Ionicons name="add-circle" size={32} color={colors.primary.main} />
          </TouchableOpacity>
        </View>

        {/* Stats Cards */}
        <View style={[styles.statsContainer, { marginBottom: spacing.lg }]}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.statsScrollContent, { paddingHorizontal: spacing.lg }]}
          >
            <View style={[
              styles.statCard,
              {
                backgroundColor: colors.background.card,
                borderRadius: borderRadius.lg,
                padding: spacing.md,
                ...shadows.sm,
              }
            ]}>
              <Text style={[
                styles.statValue,
                {
                  fontSize: typography.fontSize.xl,
                  fontWeight: typography.fontWeight.bold,
                  color: colors.text.primary,
                }
              ]}>
                {totalItems}
              </Text>
              <Text style={[
                styles.statLabel,
                {
                  fontSize: typography.fontSize.xs,
                  color: colors.text.secondary,
                  textTransform: 'uppercase',
                }
              ]}>
                Total Items
              </Text>
            </View>
            
            <View style={[
              styles.statCard,
              {
                backgroundColor: colors.background.card,
                borderRadius: borderRadius.lg,
                padding: spacing.md,

                ...shadows.sm,
              }
            ]}>
              <Text style={[
                styles.statValue,
                {
                  fontSize: getResponsiveFontSize(formatAmount(totalValue), typography.fontSize.lg),
                  fontWeight: typography.fontWeight.bold,
                  color: colors.primary.main,
                }
              ]}>
                {formatAmount(totalValue)}
              </Text>
              <Text style={[
                styles.statLabel,
                {
                  fontSize: typography.fontSize.xs,
                  color: colors.text.secondary,
                  textTransform: 'uppercase',
                }
              ]}>
                Inventory Value
              </Text>
            </View>

            <View style={[
              styles.statCard,
              {
                backgroundColor: colors.background.card,
                borderRadius: borderRadius.lg,
                padding: spacing.md,
                ...shadows.sm,
              }
            ]}>
              <Text style={[
                styles.statValue,
                {
                  fontSize: typography.fontSize.lg,
                  fontWeight: typography.fontWeight.bold,
                  color: colors.status.warning,
                }
              ]}>
                {lowStockItems}
              </Text>
              <Text style={[
                styles.statLabel,
                {
                  fontSize: typography.fontSize.xs,
                  color: colors.text.secondary,
                  textTransform: 'uppercase',
                }
              ]}>
                Low Stock
              </Text>
            </View>

            <View style={[
              styles.statCard,
              {
                backgroundColor: colors.background.card,
                borderRadius: borderRadius.lg,
                padding: spacing.md,
                marginLeft: spacing.sm,
                ...shadows.sm,
              }
            ]}>
              <Text style={[
                styles.statValue,
                {
                  fontSize: typography.fontSize.lg,
                  fontWeight: typography.fontWeight.bold,
                  color: colors.status.error,
                }
              ]}>
                {outOfStockItems}
              </Text>
              <Text style={[
                styles.statLabel,
                {
                  fontSize: typography.fontSize.xs,
                  color: colors.text.secondary,
                  textTransform: 'uppercase',
                }
              ]}>
                Out of Stock
              </Text>
            </View>
          </ScrollView>
        </View>

        {/* Filter Tabs */}
        <View style={[styles.filterContainer, { paddingHorizontal: spacing.lg, marginBottom: spacing.md }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.filterTabs}>
              {categories.map((category) => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.filterTab,
                    {
                      backgroundColor: filterCategory === category ? colors.primary.main : colors.background.card,
                      borderRadius: borderRadius.lg,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                      marginRight: spacing.sm,
                    }
                  ]}
                  onPress={() => setFilterCategory(category)}
                >
                  <Text style={[
                    styles.filterTabText,
                    {
                      fontSize: typography.fontSize.sm,
                      fontWeight: typography.fontWeight.medium,
                      color: filterCategory === category ? colors.text.inverse : colors.text.primary,
                    }
                  ]}>
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Items List */}
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          scrollEnabled={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            !loading && (
              <View style={[styles.emptyState, { paddingVertical: spacing.xl * 2 }]}>
                <Ionicons name="cube-outline" size={48} color={colors.text.secondary} />
                <Text style={[styles.emptyText, { color: colors.text.secondary, marginTop: spacing.md }]}>
                  No items yet. Add your first product or service to get started!
                </Text>
              </View>
            )
          }
          renderItem={({ item }) => (
            <TouchableOpacity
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
              onPress={() => handleItemPress(item)}
            >
              <View style={styles.itemHeader}>
                <View style={styles.itemInfo}>
                  <Text style={[
                    styles.itemName,
                    {
                      fontSize: typography.fontSize.lg,
                      fontWeight: typography.fontWeight.semibold,
                      color: colors.text.primary,
                    }
                  ]}>
                    {item.name}
                  </Text>
                  <Text style={[
                    styles.itemDescription,
                    {
                      fontSize: typography.fontSize.sm,
                      color: colors.text.secondary,
                      marginTop: spacing.xs,
                    }
                  ]}>
                    {item.description || 'No description'}
                  </Text>
                  <Text style={[
                    styles.itemSku,
                    {
                      fontSize: typography.fontSize.xs,
                      color: colors.text.disabled,
                      marginTop: spacing.xs,
                    }
                  ]}>
                    SKU: {item.sku || 'N/A'}
                  </Text>
                </View>
                
                <View style={styles.itemActions}>
                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      onPress={() => handleEditItem(item)}
                      style={[styles.actionButton, { marginRight: spacing.sm }]}
                    >
                      <Ionicons name="pencil" size={16} color={colors.primary.main} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteItem(item.id)}
                      style={styles.actionButton}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.status.error} />
                    </TouchableOpacity>
                  </View>
                  <Text style={[
                    styles.itemPrice,
                    {
                      fontSize: typography.fontSize.lg,
                      fontWeight: typography.fontWeight.bold,
                      color: colors.text.primary,
                      textAlign: 'right',
                      marginTop: spacing.xs,
                    }
                  ]}>
                                          {formatAmount(item.price || 0)}
                  </Text>
                </View>
              </View>

              <View style={[styles.itemFooter, { marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border.light }]}>
                <View style={[
                  styles.stockBadge,
                  {
                    backgroundColor: getStockColor(item),
                    borderRadius: borderRadius.sm,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: spacing.xs,
                  }
                ]}>
                  <Text style={[
                    styles.stockText,
                    {
                      fontSize: typography.fontSize.xs,
                      fontWeight: typography.fontWeight.semibold,
                      color: getStockStatus(item) === 'Service' ? colors.text.primary : colors.text.inverse,
                    }
                  ]}>
                    {getStockStatus(item)}
                  </Text>
                </View>
                
                <View style={styles.itemDetails}>
                  <Text style={[
                    styles.categoryText,
                    {
                      fontSize: typography.fontSize.xs,
                      color: colors.text.secondary,
                    }
                  ]}>
                    {item.category || 'Uncategorized'}
                  </Text>
                  {item.quantity !== null && item.quantity !== undefined && (
                    <Text style={[
                      styles.quantityText,
                      {
                        fontSize: typography.fontSize.xs,
                        color: colors.text.secondary,
                        marginLeft: spacing.md,
                      }
                    ]}>
                      Qty: {item.quantity} {item.unit || 'units'}
                    </Text>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          )}
        />

        {/* Add Item Button */}
        <View style={[styles.createButtonContainer, { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg }]}>
          <Button
            title="Add New Item"
            onPress={handleCreateItem}
            size="large"
            style={{ width: '100%' }}
          />
        </View>

        <View style={{ paddingBottom: 100 }} />

        <CreateItemModal
          visible={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onItemSaved={handleItemSaved}
          editingItem={editingItem}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '500',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {},
  statsContainer: {},
  statsScrollContent: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    minWidth: 120,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
  },
  statValue: {
    textAlign: 'center',
    marginBottom: 4,
    flexShrink: 1,
    numberOfLines: 1,
  },
  statLabel: {
    textAlign: 'center',
  },
  filterContainer: {},
  filterTabs: {
    flexDirection: 'row',
  },
  filterTab: {},
  filterTabText: {},
  itemCard: {},
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  itemInfo: {
    flex: 1,
    marginRight: 12,
  },
  itemName: {},
  itemDescription: {},
  itemSku: {},
  itemActions: {
    alignItems: 'flex-end',
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: 8,
    borderRadius: 4,
  },
  itemPrice: {},
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stockBadge: {},
  stockText: {},
  itemDetails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryText: {},
  quantityText: {},
  createButtonContainer: {},
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default ItemsScreen; 