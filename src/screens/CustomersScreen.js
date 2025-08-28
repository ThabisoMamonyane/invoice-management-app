import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, FlatList, RefreshControl, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { customersService } from '../services/dataServices';
import CreateCustomerModal from '../components/CreateCustomerModal';
import Button from '../components/Button';

const CustomersScreen = ({ navigation }) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  const { user } = useAuth();
  const [filterType, setFilterType] = useState('All');
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const { data, error } = await customersService.getAll();
      
      if (error) {
        Alert.alert('Error', 'Failed to load customers');
        return;
      }

      setCustomers(data || []);

    } catch (error) {
      console.error('Error loading customers:', error);
      Alert.alert('Error', 'Failed to load customers');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadCustomers();
  };

  const handleCreateCustomer = () => {
    setEditingCustomer(null);
    setShowCreateModal(true);
  };

  const handleEditCustomer = (customer) => {
    setEditingCustomer(customer);
    setShowCreateModal(true);
  };

  const handleDeleteCustomer = async (customerId) => {
    Alert.alert(
      'Delete Customer',
      'Are you sure you want to delete this customer? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await customersService.delete(customerId);
              if (error) {
                Alert.alert('Error', 'Failed to delete customer');
              } else {
                loadCustomers(); // Refresh the list
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete customer');
            }
          }
        }
      ]
    );
  };

  const handleCustomerSaved = () => {
    loadCustomers(); // Refresh the list
  };

  const filterOptions = ['All', 'Active', 'Inactive'];

  const getFilteredCustomers = () => {
    switch (filterType) {
      case 'Active':
        return customers.filter(customer => customer.status === 'active');
      case 'Inactive':
        return customers.filter(customer => customer.status === 'inactive');
      default:
        return customers;
    }
  };

  const filteredCustomers = getFilteredCustomers();

  const handleCustomerPress = (customer) => {
    const actions = [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Edit Customer', onPress: () => handleEditCustomer(customer) },
      { text: 'Create Invoice', onPress: () => createInvoiceForCustomer(customer) },
    ];

    Alert.alert('Customer Actions', `What would you like to do for ${customer.name}?`, actions);
  };

  const createInvoiceForCustomer = (customer) => {
    Alert.alert('Create Invoice', `Creating invoice for ${customer.name}...`);
  };

  const totalCustomers = customers.length;
  const activeCustomers = customers.filter(c => c.status === 'active').length;

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
        <View style={[styles.loadingContainer]}>
          <Text style={[styles.loadingText, { color: colors.text.primary }]}>Loading Customers...</Text>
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
            Customers
          </Text>
          <TouchableOpacity onPress={handleCreateCustomer}>
            <Ionicons name="person-add" size={32} color={colors.primary.main} />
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
                {totalCustomers}
              </Text>
              <Text style={[
                styles.statLabel,
                {
                  fontSize: typography.fontSize.xs,
                  color: colors.text.secondary,
                  textTransform: 'uppercase',
                }
              ]}>
                Total Customers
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
                {activeCustomers}
              </Text>
              <Text style={[
                styles.statLabel,
                {
                  fontSize: typography.fontSize.xs,
                  color: colors.text.secondary,
                  textTransform: 'uppercase',
                }
              ]}>
                Active Customers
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
                {customers.filter(c => c.created_at && new Date(c.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)).length}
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

        {/* Customers List */}
        <FlatList
          data={filteredCustomers}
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
                <Ionicons name="people-outline" size={48} color={colors.text.secondary} />
                <Text style={[styles.emptyText, { color: colors.text.secondary, marginTop: spacing.md }]}>
                  No customers yet. Add your first customer to get started!
                </Text>
              </View>
            )
          }
          renderItem={({ item: customer }) => (
            <TouchableOpacity
              style={[
                styles.customerCard,
                {
                  backgroundColor: colors.background.card,
                  borderRadius: borderRadius.lg,
                  padding: spacing.md,
                  marginBottom: spacing.sm,
                  ...shadows.sm,
                }
              ]}
              onPress={() => handleCustomerPress(customer)}
            >
              <View style={styles.customerHeader}>
                <View style={styles.customerAvatar}>
                  <View style={[
                    styles.avatarCircle,
                    {
                      backgroundColor: customer.status === 'active' ? colors.primary.main : colors.text.disabled,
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
                      {customer.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                    </Text>
                  </View>
                </View>

                <View style={styles.customerInfo}>
                  <Text style={[
                    styles.customerName,
                    {
                      fontSize: typography.fontSize.lg,
                      fontWeight: typography.fontWeight.semibold,
                      color: colors.text.primary,
                    }
                  ]}>
                    {customer.name}
                  </Text>
                  <Text style={[
                    styles.customerCompany,
                    {
                      fontSize: typography.fontSize.sm,
                      color: colors.text.secondary,
                      marginTop: spacing.xs,
                    }
                  ]}>
                    {customer.company || 'No company'}
                  </Text>
                  <Text style={[
                    styles.customerEmail,
                    {
                      fontSize: typography.fontSize.xs,
                      color: colors.text.disabled,
                      marginTop: spacing.xs,
                    }
                  ]}>
                    {customer.email || 'No email'}
                  </Text>
                </View>
                
                <View style={styles.customerActions}>
                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      onPress={() => handleEditCustomer(customer)}
                      style={[styles.actionButton, { marginRight: spacing.sm }]}
                    >
                      <Ionicons name="pencil" size={16} color={colors.primary.main} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteCustomer(customer.id)}
                      style={styles.actionButton}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.status.error} />
                    </TouchableOpacity>
                  </View>
                  <Text style={[
                    styles.customerStatus,
                    {
                      fontSize: typography.fontSize.xs,
                      color: colors.text.secondary,
                      textAlign: 'right',
                      marginTop: spacing.xs,
                    }
                  ]}>
                    {customer.status === 'active' ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>

              <View style={[styles.customerFooter, { marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border.light }]}>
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
                    {customer.phone || 'No phone'}
                  </Text>
                </View>
                
                <Text style={[
                  styles.lastTransactionText,
                  {
                    fontSize: typography.fontSize.xs,
                    color: colors.text.secondary,
                  }
                ]}>
                  Added: {new Date(customer.created_at).toLocaleDateString()}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />

        {/* Add Customer Button */}
        <View style={[styles.createButtonContainer, { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg }]}>
          <Button
            title="Add New Customer"
            onPress={handleCreateCustomer}
            size="large"
            style={{ width: '100%' }}
          />
        </View>

        <View style={{ paddingBottom: 100 }} />

        <CreateCustomerModal
          visible={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onCustomerSaved={handleCustomerSaved}
          editingCustomer={editingCustomer}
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
  customerCard: {},
  customerHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  customerAvatar: {
    marginRight: 12,
  },
  avatarCircle: {
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {},
  customerInfo: {
    flex: 1,
    marginRight: 12,
  },
  customerName: {},
  customerCompany: {},
  customerEmail: {},
  customerActions: {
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
  customerStatus: {},
  customerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  phoneText: {},
  lastTransactionText: {},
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

export default CustomersScreen; 