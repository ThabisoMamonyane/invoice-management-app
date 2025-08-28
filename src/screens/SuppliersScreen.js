import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, FlatList, RefreshControl, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { suppliersService } from '../services/dataServices';
import CreateSupplierModal from '../components/CreateSupplierModal';
import Button from '../components/Button';

const SuppliersScreen = ({ navigation }) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  const { user } = useAuth();
  const [filterType, setFilterType] = useState('All');
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);

  useEffect(() => {
    loadSuppliers();
  }, []);

  const loadSuppliers = async () => {
    try {
      setLoading(true);
      const { data, error } = await suppliersService.getAll();
      
      if (error) {
        Alert.alert('Error', 'Failed to load suppliers');
        return;
      }

      setSuppliers(data || []);

    } catch (error) {
      console.error('Error loading suppliers:', error);
      Alert.alert('Error', 'Failed to load suppliers');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadSuppliers();
  };

  const handleCreateSupplier = () => {
    setEditingSupplier(null);
    setShowCreateModal(true);
  };

  const handleEditSupplier = (supplier) => {
    setEditingSupplier(supplier);
    setShowCreateModal(true);
  };

  const handleDeleteSupplier = async (supplierId) => {
    Alert.alert(
      'Delete Supplier',
      'Are you sure you want to delete this supplier?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await suppliersService.delete(supplierId);
              if (error) {
                Alert.alert('Error', 'Failed to delete supplier');
              } else {
                loadSuppliers();
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete supplier');
            }
          }
        }
      ]
    );
  };

  const handleSupplierSaved = () => {
    loadSuppliers();
  };

  const filterOptions = ['All', 'Active', 'Inactive'];

  const getFilteredSuppliers = () => {
    switch (filterType) {
      case 'Active':
        return suppliers.filter(supplier => supplier.status === 'active');
      case 'Inactive':
        return suppliers.filter(supplier => supplier.status === 'inactive');
      default:
        return suppliers;
    }
  };

  const filteredSuppliers = getFilteredSuppliers();

  const handleSupplierPress = (supplier) => {
    const actions = [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Edit Supplier', onPress: () => handleEditSupplier(supplier) },
      { text: 'Create Order', onPress: () => createOrderForSupplier(supplier) },
    ];

    Alert.alert('Supplier Actions', `What would you like to do for ${supplier.name}?`, actions);
  };

  const createOrderForSupplier = (supplier) => {
    Alert.alert('Create Order', `Creating purchase order for ${supplier.name}...`);
  };

  const totalSuppliers = suppliers.length;
  const activeSuppliers = suppliers.filter(s => s.status === 'active').length;

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
        <View style={[styles.loadingContainer]}>
          <Text style={[styles.loadingText, { color: colors.text.primary }]}>Loading Suppliers...</Text>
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
            Suppliers
          </Text>
          <TouchableOpacity onPress={handleCreateSupplier}>
            <Ionicons name="add-circle" size={32} color={colors.primary.main} />
          </TouchableOpacity>
        </View>

        {/* Stats Cards */}
        <View style={[styles.statsContainer, { paddingHorizontal: spacing.lg, marginBottom: spacing.lg }]}>
          <View style={styles.statsRow}>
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
                {totalSuppliers}
              </Text>
              <Text style={[
                styles.statLabel,
                {
                  fontSize: typography.fontSize.xs,
                  color: colors.text.secondary,
                  textTransform: 'uppercase',
                }
              ]}>
                Total Suppliers
              </Text>
            </View>
            
            <View style={[
              styles.statCard,
              {
                backgroundColor: colors.background.card,
                borderRadius: borderRadius.lg,
                padding: spacing.md,
                marginHorizontal: spacing.sm,
                ...shadows.sm,
              }
            ]}>
              <Text style={[
                styles.statValue,
                {
                  fontSize: typography.fontSize.xl,
                  fontWeight: typography.fontWeight.bold,
                  color: colors.status.success,
                }
              ]}>
                {activeSuppliers}
              </Text>
              <Text style={[
                styles.statLabel,
                {
                  fontSize: typography.fontSize.xs,
                  color: colors.text.secondary,
                  textTransform: 'uppercase',
                }
              ]}>
                Active Suppliers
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
                  color: colors.primary.main,
                }
              ]}>
                {suppliers.filter(s => s.created_at && new Date(s.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)).length}
              </Text>
              <Text style={[
                styles.statLabel,
                {
                  fontSize: typography.fontSize.xs,
                  color: colors.text.secondary,
                  textTransform: 'uppercase',
                }
              ]}>
                New This Month
              </Text>
            </View>
          </View>
        </View>

        {/* Filter Tabs */}
        <View style={[styles.filterContainer, { paddingHorizontal: spacing.lg, marginBottom: spacing.md }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.filterTabs}>
              {filterOptions.map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.filterTab,
                    {
                      backgroundColor: filterType === option ? colors.primary.main : colors.background.card,
                      borderRadius: borderRadius.lg,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                      marginRight: spacing.sm,
                    }
                  ]}
                  onPress={() => setFilterType(option)}
                >
                  <Text style={[
                    styles.filterTabText,
                    {
                      fontSize: typography.fontSize.sm,
                      fontWeight: typography.fontWeight.medium,
                      color: filterType === option ? colors.text.inverse : colors.text.primary,
                    }
                  ]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Suppliers List */}
        <FlatList
          data={filteredSuppliers}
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
                <Ionicons name="business-outline" size={48} color={colors.text.secondary} />
                <Text style={[styles.emptyText, { color: colors.text.secondary, marginTop: spacing.md }]}>
                  No suppliers yet. Add your first supplier to get started!
                </Text>
              </View>
            )
          }
          renderItem={({ item: supplier }) => (
            <TouchableOpacity
              style={[
                styles.supplierCard,
                {
                  backgroundColor: colors.background.card,
                  borderRadius: borderRadius.lg,
                  padding: spacing.md,
                  marginBottom: spacing.sm,
                  ...shadows.sm,
                }
              ]}
              onPress={() => handleSupplierPress(supplier)}
            >
              <View style={styles.supplierHeader}>
                <View style={styles.supplierAvatar}>
                  <View style={[
                    styles.avatarCircle,
                    {
                      backgroundColor: supplier.status === 'active' ? colors.primary.main : colors.text.disabled,
                      borderRadius: borderRadius.full,
                    }
                  ]}>
                    <Text style={[
                      styles.avatarText,
                      {
                        fontSize: typography.fontSize.lg,
                        fontWeight: typography.fontWeight.bold,
                        color: colors.text.inverse,
                      }
                    ]}>
                      {supplier.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                    </Text>
                  </View>
                </View>

                <View style={styles.supplierInfo}>
                  <Text style={[
                    styles.supplierName,
                    {
                      fontSize: typography.fontSize.lg,
                      fontWeight: typography.fontWeight.semibold,
                      color: colors.text.primary,
                    }
                  ]}>
                    {supplier.name}
                  </Text>
                  <Text style={[
                    styles.contactPerson,
                    {
                      fontSize: typography.fontSize.sm,
                      color: colors.text.secondary,
                      marginTop: spacing.xs,
                    }
                  ]}>
                    {supplier.contact_person || 'No contact person'}
                  </Text>
                  <Text style={[
                    styles.supplierCategory,
                    {
                      fontSize: typography.fontSize.xs,
                      color: colors.text.disabled,
                      marginTop: spacing.xs,
                    }
                  ]}>
                    {supplier.category || 'No category'}
                  </Text>
                </View>
                
                <View style={styles.supplierActions}>
                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      onPress={() => handleEditSupplier(supplier)}
                      style={[styles.actionButton, { marginRight: spacing.sm }]}
                    >
                      <Ionicons name="pencil" size={16} color={colors.primary.main} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteSupplier(supplier.id)}
                      style={styles.actionButton}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.status.error} />
                    </TouchableOpacity>
                  </View>
                  <Text style={[
                    styles.supplierStatus,
                    {
                      fontSize: typography.fontSize.xs,
                      color: colors.text.secondary,
                      textAlign: 'right',
                      marginTop: spacing.xs,
                    }
                  ]}>
                    {supplier.status === 'active' ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>

              <View style={[styles.supplierFooter, { marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border.light }]}>
                <View style={styles.contactInfo}>
                  <Ionicons name="call" size={14} color={colors.text.secondary} />
                  <Text style={[
                    styles.phoneText,
                    {
                      fontSize: typography.fontSize.xs,
                      color: colors.text.secondary,
                      marginLeft: spacing.xs,
                    }
                  ]}>
                    {supplier.phone || 'No phone'}
                  </Text>
                </View>
                
                <Text style={[
                  styles.paymentTerms,
                  {
                    fontSize: typography.fontSize.xs,
                    color: colors.text.secondary,
                  }
                ]}>
                  Terms: {supplier.payment_terms || 'Net 30'}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />

        {/* Add Supplier Button */}
        <View style={[styles.createButtonContainer, { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg }]}>
          <Button
            title="Add New Supplier"
            onPress={handleCreateSupplier}
            size="large"
            style={{ width: '100%' }}
          />
        </View>

        <View style={{ paddingBottom: 100 }} />

        <CreateSupplierModal
          visible={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSupplierSaved={handleSupplierSaved}
          editingSupplier={editingSupplier}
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
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {},
  statLabel: {},
  filterContainer: {},
  filterTabs: {
    flexDirection: 'row',
  },
  filterTab: {},
  filterTabText: {},
  supplierCard: {},
  supplierHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  supplierAvatar: {
    marginRight: 12,
  },
  avatarCircle: {
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {},
  supplierInfo: {
    flex: 1,
    marginRight: 12,
  },
  supplierName: {},
  contactPerson: {},
  supplierCategory: {},
  supplierActions: {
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
  supplierStatus: {},
  supplierFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  phoneText: {},
  paymentTerms: {},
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

export default SuppliersScreen; 