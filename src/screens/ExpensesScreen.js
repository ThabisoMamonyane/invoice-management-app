import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useCurrencyFormat } from '../hooks/useCurrencyFormat';
import { expensesService, expenseCategoriesService } from '../services/dataServices';
import CreateExpenseModal from '../components/CreateExpenseModal';

const ExpensesScreen = ({ navigation }) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  const { formatAmount } = useCurrencyFormat();
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [totalExpenses, setTotalExpenses] = useState(0);

  const handleCreateExpense = () => {
    setEditingExpense(null);
    setShowCreateModal(true);
  };

  // Add navigation header button - must be at top level
  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          style={[
            {
              backgroundColor: colors.primary.main,
              borderRadius: borderRadius.full,
              width: 36,
              height: 36,
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: spacing.md,
            },
          ]}
          onPress={handleCreateExpense}
        >
          <Ionicons name="add" size={20} color="white" />
        </TouchableOpacity>
      ),
      headerStyle: {
        backgroundColor: colors.background.primary,
      },
      headerTintColor: colors.text.primary,
      headerTitleStyle: {
        fontWeight: typography.fontWeight.semibold,
      },
    });
  }, [navigation, colors, spacing, borderRadius, typography, handleCreateExpense]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([loadExpenses(), loadCategories()]);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadExpenses = async () => {
    try {
      const { data, error } = await expensesService.getAll();
      if (error) {
        Alert.alert('Error', 'Failed to load expenses');
        return;
      }
      
      setExpenses(data || []);
      
      // Calculate total expenses for current month
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      const monthlyTotal = (data || [])
        .filter(expense => {
          const expenseDate = new Date(expense.expense_date);
          return expenseDate.getMonth() === currentMonth && 
                 expenseDate.getFullYear() === currentYear &&
                 expense.status === 'paid';
        })
        .reduce((sum, expense) => sum + parseFloat(expense.amount), 0);
      
      setTotalExpenses(monthlyTotal);
    } catch (error) {
      console.error('Error loading expenses:', error);
    }
  };

  const loadCategories = async () => {
    try {
      const { data, error } = await expenseCategoriesService.getAll();
      if (error) {
        console.error('Error loading categories:', error);
        return;
      }
      setCategories(data || []);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleEditExpense = (expense) => {
    setEditingExpense(expense);
    setShowCreateModal(true);
  };

  const handleExpenseSaved = () => {
    loadExpenses();
    setShowCreateModal(false);
    setEditingExpense(null);
  };

  const handleDeleteExpense = async (expenseId) => {
    Alert.alert(
      'Delete Expense',
      'Are you sure you want to delete this expense?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await expensesService.delete(expenseId);
              if (error) {
                Alert.alert('Error', 'Failed to delete expense');
              } else {
                loadExpenses();
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete expense');
            }
          }
        }
      ]
    );
  };

  const getFilteredExpenses = () => {
    if (selectedFilter === 'all') return expenses;
    
    return expenses.filter(expense => {
      switch (selectedFilter) {
        case 'thisMonth':
          const currentMonth = new Date().getMonth();
          const currentYear = new Date().getFullYear();
          const expenseDate = new Date(expense.expense_date);
          return expenseDate.getMonth() === currentMonth && 
                 expenseDate.getFullYear() === currentYear;
        case 'pending':
          return expense.status === 'pending';
        case 'taxDeductible':
          return expense.tax_deductible;
        default:
          return true;
      }
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'paid':
        return colors.status.success;
      case 'pending':
        return colors.status.warning;
      case 'cancelled':
        return colors.status.error;
      default:
        return colors.text.secondary;
    }
  };

  const renderExpenseItem = ({ item: expense }) => (
    <TouchableOpacity
      style={[
        styles.expenseCard,
        {
          backgroundColor: colors.background.card,
          borderRadius: borderRadius.lg,
          marginBottom: spacing.md,
          padding: spacing.lg,
          ...shadows.sm,
        },
      ]}
      onPress={() => handleEditExpense(expense)}
    >
      <View style={styles.expenseHeader}>
        <View style={styles.expenseInfo}>
          <Text
            style={[
              styles.expenseDescription,
              {
                fontSize: typography.fontSize.lg,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text.primary,
              },
            ]}
          >
            {expense.description}
          </Text>
          <Text
            style={[
              styles.expenseNumber,
              {
                fontSize: typography.fontSize.sm,
                color: colors.text.secondary,
              },
            ]}
          >
            {expense.expense_number}
          </Text>
        </View>
        <View style={styles.expenseAmount}>
          <Text
            style={[
              styles.amount,
              {
                fontSize: typography.fontSize.xl,
                fontWeight: typography.fontWeight.bold,
                color: colors.text.primary,
              },
            ]}
          >
            {formatAmount(expense.amount)}
          </Text>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: getStatusColor(expense.status),
                borderRadius: borderRadius.full,
                paddingHorizontal: spacing.sm,
                paddingVertical: spacing.xs,
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                {
                  fontSize: typography.fontSize.xs,
                  fontWeight: typography.fontWeight.medium,
                  color: 'white',
                  textTransform: 'uppercase',
                },
              ]}
            >
              {expense.status}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.expenseDetails}>
        <View style={styles.detailRow}>
          <Ionicons
            name="calendar-outline"
            size={16}
            color={colors.text.secondary}
          />
          <Text
            style={[
              styles.detailText,
              {
                fontSize: typography.fontSize.sm,
                color: colors.text.secondary,
                marginLeft: spacing.xs,
              },
            ]}
          >
            {new Date(expense.expense_date).toLocaleDateString()}
          </Text>
        </View>

        {expense.expense_categories && (
          <View style={styles.detailRow}>
            <View
              style={[
                styles.categoryDot,
                {
                  backgroundColor: expense.expense_categories.color,
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                },
              ]}
            />
            <Text
              style={[
                styles.detailText,
                {
                  fontSize: typography.fontSize.sm,
                  color: colors.text.secondary,
                  marginLeft: spacing.xs,
                },
              ]}
            >
              {expense.expense_categories.name}
            </Text>
          </View>
        )}

        {expense.suppliers && (
          <View style={styles.detailRow}>
            <Ionicons
              name="business-outline"
              size={16}
              color={colors.text.secondary}
            />
            <Text
              style={[
                styles.detailText,
                {
                  fontSize: typography.fontSize.sm,
                  color: colors.text.secondary,
                  marginLeft: spacing.xs,
                },
              ]}
            >
              {expense.suppliers.name}
            </Text>
          </View>
        )}

        {expense.tax_deductible && (
          <View style={styles.detailRow}>
            <Ionicons
              name="receipt-outline"
              size={16}
              color={colors.status.success}
            />
            <Text
              style={[
                styles.detailText,
                {
                  fontSize: typography.fontSize.sm,
                  color: colors.status.success,
                  marginLeft: spacing.xs,
                },
              ]}
            >
              Tax Deductible
            </Text>
          </View>
        )}
      </View>

      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeleteExpense(expense.id)}
      >
        <Ionicons name="trash-outline" size={20} color={colors.status.error} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const filterOptions = [
    { key: 'all', label: 'All' },
    { key: 'thisMonth', label: 'This Month' },
    { key: 'pending', label: 'Pending' },
    { key: 'taxDeductible', label: 'Tax Deductible' },
  ];

  if (loading) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          { backgroundColor: colors.background.primary },
        ]}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary.main} />
          <Text
            style={[
              styles.loadingText,
              {
                fontSize: typography.fontSize.base,
                color: colors.text.secondary,
                marginTop: spacing.md,
              },
            ]}
          >
            Loading expenses...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background.primary }]}
    >

      {/* Summary Card */}
      <View
        style={[
          styles.summaryCard,
          {
            backgroundColor: colors.background.card,
            marginHorizontal: spacing.lg,
            marginBottom: spacing.lg,
            padding: spacing.lg,
            borderRadius: borderRadius.lg,
            ...shadows.sm,
          },
        ]}
      >
        <Text
          style={[
            styles.summaryLabel,
            {
              fontSize: typography.fontSize.sm,
              color: colors.text.secondary,
              marginBottom: spacing.xs,
            },
          ]}
        >
          Total Expenses This Month
        </Text>
        <Text
          style={[
            styles.summaryAmount,
            {
              fontSize: typography.fontSize.xxl,
              fontWeight: typography.fontWeight.bold,
              color: colors.status.error,
            },
          ]}
        >
          {formatAmount(totalExpenses)}
        </Text>
        <Text
          style={[
            styles.summaryCount,
            {
              fontSize: typography.fontSize.sm,
              color: colors.text.secondary,
              marginTop: spacing.xs,
            },
          ]}
        >
          {getFilteredExpenses().length} expense{getFilteredExpenses().length !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Filter Buttons */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          marginBottom: spacing.md,
        }}
      >
        {filterOptions.map((option) => (
          <TouchableOpacity
            key={option.key}
            style={[
              styles.filterButton,
              {
                backgroundColor:
                  selectedFilter === option.key
                    ? colors.primary.main
                    : colors.background.card,
                borderRadius: borderRadius.full,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.sm,
                marginRight: spacing.md,
              },
            ]}
            onPress={() => setSelectedFilter(option.key)}
          >
            <Text
              style={[
                styles.filterText,
                {
                  fontSize: typography.fontSize.sm,
                  fontWeight: typography.fontWeight.medium,
                  color:
                    selectedFilter === option.key
                      ? 'white'
                      : colors.text.primary,
                },
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Expenses List */}
      <FlatList
        data={getFilteredExpenses()}
        renderItem={renderExpenseItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.xl,
        }}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons
              name="receipt-outline"
              size={64}
              color={colors.text.disabled}
            />
            <Text
              style={[
                styles.emptyText,
                {
                  fontSize: typography.fontSize.lg,
                  color: colors.text.secondary,
                  marginTop: spacing.lg,
                  textAlign: 'center',
                },
              ]}
            >
              No expenses found
            </Text>
            <Text
              style={[
                styles.emptySubtext,
                {
                  fontSize: typography.fontSize.base,
                  color: colors.text.disabled,
                  marginTop: spacing.sm,
                  textAlign: 'center',
                },
              ]}
            >
              Tap the + button to add your first expense
            </Text>
          </View>
        }
      />

      {/* Create/Edit Expense Modal */}
      <CreateExpenseModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onExpenseSaved={handleExpenseSaved}
        editingExpense={editingExpense}
        categories={categories}
      />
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
  summaryCard: {
    alignItems: 'center',
  },
  filterContainer: {
    flexGrow: 0,
  },
  expenseCard: {
    position: 'relative',
  },
  expenseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseAmount: {
    alignItems: 'flex-end',
  },
  expenseDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deleteButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
});

export default ExpensesScreen; 