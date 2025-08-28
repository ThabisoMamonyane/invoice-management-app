import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, RefreshControl, Modal, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { invoicesService, customersService, itemsService, profileService, expensesService } from '../services/dataServices';
import { useCurrencyFormat } from '../hooks/useCurrencyFormat';

const DashboardScreen = ({ navigation }) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  const { user } = useAuth();
  const { formatAmountCompact } = useCurrencyFormat();
  const [dashboardData, setDashboardData] = useState({
    totalRevenue: 0,
    paidInvoices: 0,
    unpaidInvoices: 0,
    totalExpenses: 0,
    totalCustomers: 0,
    totalItems: 0,
    recentActivities: [],
    periodRevenue: 0,
    periodData: []
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [profile, setProfile] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('Weekly');
  const [showPeriodPicker, setShowPeriodPicker] = useState(false);

  const periodOptions = ['Daily', 'Weekly', 'Monthly', 'Yearly'];

  useEffect(() => {
    loadDashboardData();
  }, [selectedPeriod]);

  const calculatePeriodData = (invoices, period) => {
    const now = new Date();
    let periodData = [];
    let periodRevenue = 0;

    // Filter paid invoices only for revenue calculation
    const paidInvoices = invoices.filter(inv => inv.status === 'paid' || inv.status === 'partially_paid');

    switch (period) {
      case 'Daily':
        // Last 7 days
        for (let i = 6; i >= 0; i--) {
          const date = new Date(now);
          date.setDate(date.getDate() - i);
          const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
          const dayEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
          
          const dayRevenue = paidInvoices
            .filter(inv => {
              const invDate = new Date(inv.created_at);
              return invDate >= dayStart && invDate < dayEnd;
            })
            .reduce((sum, inv) => sum + parseFloat(inv.paid_amount || inv.total_amount || 0), 0);
          
          periodData.push(dayRevenue);
          if (i === 0) periodRevenue = dayRevenue; // Today's revenue
        }
        break;

      case 'Weekly':
        // Last 4 weeks
        for (let i = 3; i >= 0; i--) {
          const weekStart = new Date(now);
          weekStart.setDate(weekStart.getDate() - (weekStart.getDay() + 7 * i));
          weekStart.setHours(0, 0, 0, 0);
          const weekEnd = new Date(weekStart);
          weekEnd.setDate(weekEnd.getDate() + 7);
          
          const weekRevenue = paidInvoices
            .filter(inv => {
              const invDate = new Date(inv.created_at);
              return invDate >= weekStart && invDate < weekEnd;
            })
            .reduce((sum, inv) => sum + parseFloat(inv.paid_amount || inv.total_amount || 0), 0);
          
          periodData.push(weekRevenue);
          if (i === 0) periodRevenue = weekRevenue; // This week's revenue
        }
        break;

      case 'Monthly':
        // Last 6 months
        for (let i = 5; i >= 0; i--) {
          const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
          
          const monthRevenue = paidInvoices
            .filter(inv => {
              const invDate = new Date(inv.created_at);
              return invDate >= monthStart && invDate <= monthEnd;
            })
            .reduce((sum, inv) => sum + parseFloat(inv.paid_amount || inv.total_amount || 0), 0);
          
          periodData.push(monthRevenue);
          if (i === 0) periodRevenue = monthRevenue; // This month's revenue
        }
        break;

      case 'Yearly':
        // Last 3 years
        for (let i = 2; i >= 0; i--) {
          const yearStart = new Date(now.getFullYear() - i, 0, 1);
          const yearEnd = new Date(now.getFullYear() - i + 1, 0, 0);
          
          const yearRevenue = paidInvoices
            .filter(inv => {
              const invDate = new Date(inv.created_at);
              return invDate >= yearStart && invDate <= yearEnd;
            })
            .reduce((sum, inv) => sum + parseFloat(inv.paid_amount || inv.total_amount || 0), 0);
          
          periodData.push(yearRevenue);
          if (i === 0) periodRevenue = yearRevenue; // This year's revenue
        }
        break;

      default:
        periodRevenue = paidInvoices.reduce((sum, inv) => sum + parseFloat(inv.paid_amount || inv.total_amount || 0), 0);
        periodData = [periodRevenue];
    }

    return { periodRevenue, periodData };
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load profile data
      const { data: profileData } = await profileService.get();
      setProfile(profileData);

      // Load invoices for revenue calculation
      const { data: invoices } = await invoicesService.getAll();
      
      // Load customers count
      const { data: customers } = await customersService.getAll();
      
      // Load items count
      const { data: items } = await itemsService.getAll();
      
      // Load expenses for expense calculation
      const { data: expenses } = await expensesService.getAll();

      // Calculate metrics
      const paidInvoices = invoices?.filter(inv => inv.status === 'paid' || inv.status === 'partially_paid') || [];
      const unpaidInvoices = invoices?.filter(inv => inv.status !== 'paid' && inv.status !== 'cancelled' && inv.status !== 'partially_paid') || [];
      const totalRevenue = paidInvoices.reduce((sum, inv) => sum + (parseFloat(inv.paid_amount || inv.total_amount) || 0), 0);
      const unpaidAmount = unpaidInvoices.reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0);
      
      // Calculate total expenses for current month
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      const totalExpenses = (expenses || [])
        .filter(expense => {
          const expenseDate = new Date(expense.expense_date);
          return expenseDate.getMonth() === currentMonth && 
                 expenseDate.getFullYear() === currentYear &&
                 expense.status === 'paid';
        })
        .reduce((sum, expense) => sum + parseFloat(expense.amount), 0);

      // Calculate period-based revenue
      const { periodRevenue, periodData } = calculatePeriodData(invoices || [], selectedPeriod);

      // Create recent activities from invoices
      const recentActivities = (invoices || [])
        .slice(0, 4)
        .map(invoice => ({
          id: invoice.id,
          name: invoice.customers?.name || 'Unknown Customer',
          reference: invoice.invoice_number,
          date: `Created ${new Date(invoice.created_at).toLocaleDateString()}`,
          amount: formatAmountCompact(invoice.total_amount || 0),
          status: invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1),
          statusColor: invoice.status === 'paid' ? colors.status.success : 
                      invoice.status === 'overdue' ? colors.status.error : colors.status.pending,
        }));

      setDashboardData({
        totalRevenue,
        unpaidAmount,
        totalExpenses,
        paidInvoices: paidInvoices.length,
        unpaidInvoices: unpaidInvoices.length,
        totalCustomers: customers?.length || 0,
        totalItems: items?.length || 0,
        recentActivities,
        periodRevenue,
        periodData
      });

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  const statsData = [
    { label: 'Paid Invoice', amount: formatAmountCompact(dashboardData.totalRevenue), color: colors.status.success },
    { label: 'Unpaid Invoice', amount: formatAmountCompact(dashboardData.unpaidAmount || 0), color: colors.status.pending },
    { label: 'This Month Expenses', amount: formatAmountCompact(dashboardData.totalExpenses), color: colors.status.error },
  ];

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
        <View style={[styles.loadingContainer, { backgroundColor: colors.background.primary }]}>
          <Text style={[styles.loadingText, { color: colors.text.primary }]}>Loading Dashboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <ScrollView 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={{ paddingTop: 30 }}
      >
        {/* Header */}
        <View style={[styles.header, { paddingHorizontal: spacing.lg, paddingVertical: spacing.md }]}>
          <View style={styles.headerLeft}>
            <View style={[
              styles.avatar, 
              { 
                backgroundColor: profile?.avatar_url ? 'transparent' : colors.background.surface,
                overflow: 'hidden',
                borderRadius: 25,
              }
            ]}>
              {profile?.avatar_url ? (
                <Image
                  source={{ uri: profile.avatar_url }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              ) : (
                <Ionicons name="person" size={24} color={colors.text.secondary} />
              )}
            </View>
            <View>
              <Text style={[
                styles.greeting,
                {
                  fontSize: typography.fontSize.base,
                  color: colors.text.secondary,
                }
              ]}>
                Welcome👋
              </Text>
              <Text style={[
                styles.userName,
                {
                  fontSize: typography.textStyles.header.fontSize,
                  fontWeight: typography.textStyles.header.fontWeight,
                  color: colors.text.primary,
                }
              ]}>
                {profile?.first_name || user?.email?.split('@')[0] || 'User'}
              </Text>
            </View>
          </View>
          <TouchableOpacity>
            <Ionicons name="settings-outline" size={24} color={colors.text.secondary} />
          </TouchableOpacity>
        </View>

        {/* Balance Card */}
        <View style={[
          styles.balanceCard,
          {
            backgroundColor: colors.secondary.background,
            borderRadius: borderRadius.xl,
            marginHorizontal: spacing.lg,
            marginVertical: spacing.md,
            padding: spacing.lg,
            ...shadows.md,
          }
        ]}>
          <Text style={[
            styles.balanceLabel,
            {
              fontSize: typography.fontSize.sm,
              fontWeight: typography.fontWeight.medium,
              color: colors.text.secondary,
              marginBottom: spacing.sm,
            }
          ]}>
            {selectedPeriod} Revenue
          </Text>
          <Text style={[
            styles.balanceAmount,
            {
              fontSize: typography.fontSize['4xl'],
              fontWeight: typography.fontWeight.bold,
              color: colors.text.primary,
              marginBottom: spacing.md,
            }
          ]}>
            {formatAmountCompact(dashboardData.periodRevenue || dashboardData.totalRevenue)}
          </Text>
          
          <TouchableOpacity 
            style={[
              styles.periodSelector,
              {
                backgroundColor: colors.primary.main,
                borderRadius: borderRadius.lg,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                alignSelf: 'flex-start',
              }
            ]}
            onPress={() => setShowPeriodPicker(true)}
          >
            <Text style={[
              styles.periodText,
              {
                fontSize: typography.fontSize.sm,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text.inverse,
              }
            ]}>
              {selectedPeriod} ▼
            </Text>
          </TouchableOpacity>

          {/* Simple Chart */}
          <View style={[styles.chartContainer, { marginTop: spacing.md }]}>
            <Text style={[
              styles.chartLabel,
              {
                fontSize: typography.fontSize.xs,
                color: colors.text.secondary,
                textAlign: 'right',
              }
            ]}>
              {formatAmountCompact(Math.max(...(dashboardData.periodData || [0])))}
            </Text>
            <View style={[styles.chartLine, { backgroundColor: colors.primary.main }]} />
            <View style={styles.chartValues}>
              <Text style={[styles.chartValue, { color: colors.text.secondary }]}>
                {formatAmountCompact(dashboardData.periodData?.[0] || 0)}
              </Text>
              <Text style={[styles.chartValue, { color: colors.text.secondary }]}>
                {formatAmountCompact(dashboardData.periodData?.[dashboardData.periodData.length - 1] || 0)}
              </Text>
            </View>
          </View>
        </View>

        {/* Stats Row */}
        <View style={[styles.statsRow, { paddingHorizontal: spacing.lg, marginBottom: spacing.lg }]}>
          {statsData.map((stat, index) => (
            <View
              key={index}
              style={[
                styles.statCard,
                {
                  backgroundColor: colors.background.card,
                  borderRadius: borderRadius.lg,
                  padding: spacing.md,
                  marginHorizontal: spacing.xs,
                  flex: 1,
                  ...shadows.sm,
                }
              ]}
            >
              <Text style={[
                styles.statLabel,
                {
                  fontSize: typography.fontSize.xs,
                  fontWeight: typography.fontWeight.medium,
                  color: colors.text.secondary,
                  marginBottom: spacing.xs,
                  textTransform: 'uppercase',
                }
              ]}>
                {stat.label}
              </Text>
              <Text style={[
                styles.statAmount,
                {
                  fontSize: typography.fontSize.lg,
                  fontWeight: typography.fontWeight.bold,
                  color: colors.text.primary,
                }
              ]}>
                {stat.amount}
              </Text>
            </View>
          ))}
        </View>

        {/* Management Cards */}
        <View style={[styles.sectionHeader, { paddingHorizontal: spacing.lg, marginBottom: spacing.md }]}>
          <Text style={[
            styles.sectionTitle,
            {
              fontSize: typography.textStyles.title.fontSize,
              fontWeight: typography.textStyles.title.fontWeight,
              color: colors.text.primary,
            }
          ]}>
            Management
          </Text>
        </View>

        <View style={[styles.managementGrid, { paddingHorizontal: spacing.lg, marginBottom: spacing.lg }]}>
          <TouchableOpacity
            style={[
              styles.managementCard,
              {
                backgroundColor: colors.background.card,
                borderRadius: borderRadius.lg,
                padding: spacing.lg,
                ...shadows.sm,
              }
            ]}
            onPress={() => navigation.navigate('Expenses')}
          >
            <View style={[
              styles.managementIcon,
              {
                backgroundColor: colors.primary.main + '20',
                borderRadius: borderRadius.full,
                width: 48,
                height: 48,
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: spacing.sm,
              }
            ]}>
              <Ionicons name="card" size={24} color={colors.primary.main} />
            </View>
            <Text style={[
              styles.managementTitle,
              {
                fontSize: typography.fontSize.base,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text.primary,
                marginBottom: spacing.xs,
              }
            ]}>
              Expenses
            </Text>
            <Text style={[
              styles.managementSubtitle,
              {
                fontSize: typography.fontSize.sm,
                color: colors.text.secondary,
              }
            ]}>
              Track business expenses
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.managementCard,
              {
                backgroundColor: colors.background.card,
                borderRadius: borderRadius.lg,
                padding: spacing.lg,
                ...shadows.sm,
              }
            ]}
            onPress={() => navigation.navigate('Items')}
          >
            <View style={[
              styles.managementIcon,
              {
                backgroundColor: colors.primary.main + '20',
                borderRadius: borderRadius.full,
                width: 48,
                height: 48,
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: spacing.sm,
              }
            ]}>
              <Ionicons name="cube" size={24} color={colors.primary.main} />
            </View>
            <Text style={[
              styles.managementTitle,
              {
                fontSize: typography.fontSize.base,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text.primary,
                marginBottom: spacing.xs,
              }
            ]}>
              Items
            </Text>
            <Text style={[
              styles.managementSubtitle,
              {
                fontSize: typography.fontSize.sm,
                color: colors.text.secondary,
              }
            ]}>
              Manage inventory
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.managementCard,
              {
                backgroundColor: colors.background.card,
                borderRadius: borderRadius.lg,
                padding: spacing.lg,
                ...shadows.sm,
              }
            ]}
            onPress={() => navigation.navigate('Customers')}
          >
            <View style={[
              styles.managementIcon,
              {
                backgroundColor: colors.primary.main + '20',
                borderRadius: borderRadius.full,
                width: 48,
                height: 48,
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: spacing.sm,
              }
            ]}>
              <Ionicons name="people" size={24} color={colors.primary.main} />
            </View>
            <Text style={[
              styles.managementTitle,
              {
                fontSize: typography.fontSize.base,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text.primary,
                marginBottom: spacing.xs,
              }
            ]}>
              Customers
            </Text>
            <Text style={[
              styles.managementSubtitle,
              {
                fontSize: typography.fontSize.sm,
                color: colors.text.secondary,
              }
            ]}>
              Manage client relationships
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.managementCard,
              {
                backgroundColor: colors.background.card,
                borderRadius: borderRadius.lg,
                padding: spacing.lg,
                ...shadows.sm,
              }
            ]}
            onPress={() => navigation.navigate('Suppliers')}
          >
            <View style={[
              styles.managementIcon,
              {
                backgroundColor: colors.primary.main + '20',
                borderRadius: borderRadius.full,
                width: 48,
                height: 48,
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: spacing.sm,
              }
            ]}>
              <Ionicons name="business" size={24} color={colors.primary.main} />
            </View>
            <Text style={[
              styles.managementTitle,
              {
                fontSize: typography.fontSize.base,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text.primary,
                marginBottom: spacing.xs,
              }
            ]}>
              Suppliers
            </Text>
            <Text style={[
              styles.managementSubtitle,
              {
                fontSize: typography.fontSize.sm,
                color: colors.text.secondary,
              }
            ]}>
              Manage vendor relationships
            </Text>
          </TouchableOpacity>
        </View>

        {/* Recent Activity Section */}
        <View style={[styles.sectionHeader, { paddingHorizontal: spacing.lg, marginBottom: spacing.md }]}>
          <Text style={[
            styles.sectionTitle,
            {
              fontSize: typography.textStyles.title.fontSize,
              fontWeight: typography.textStyles.title.fontWeight,
              color: colors.text.primary,
            }
          ]}>
            Recent Activity
          </Text>
          <TouchableOpacity>
            <Text style={[
              styles.seeAllText,
              {
                fontSize: typography.fontSize.sm,
                fontWeight: typography.fontWeight.medium,
                color: colors.primary.main,
              }
            ]}>
              See all
            </Text>
          </TouchableOpacity>
        </View>

        {/* Activity List */}
        <View style={{ paddingBottom: 100 }}>
          {dashboardData.recentActivities.length > 0 ? dashboardData.recentActivities.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.activityItem,
                {
                  backgroundColor: colors.background.card,
                  marginHorizontal: spacing.lg,
                  marginBottom: spacing.sm,
                  padding: spacing.md,
                  borderRadius: borderRadius.lg,
                  ...shadows.sm,
                }
              ]}
            >
              <View style={[styles.activityAvatar, { backgroundColor: colors.background.surface }]}>
                <Ionicons name="person" size={20} color={colors.text.secondary} />
              </View>
              
              <View style={styles.activityContent}>
                <Text style={[
                  styles.activityName,
                  {
                    fontSize: typography.fontSize.base,
                    fontWeight: typography.fontWeight.semibold,
                    color: colors.text.primary,
                    marginBottom: 2,
                  }
                ]}>
                  {item.name}
                </Text>
                <Text style={[
                  styles.activitySubtitle,
                  {
                    fontSize: typography.fontSize.xs,
                    color: colors.text.secondary,
                  }
                ]}>
                  {item.reference} • {item.date}
                </Text>
              </View>

              <View style={styles.activityRight}>
                <Text style={[
                  styles.activityAmount,
                  {
                    fontSize: typography.fontSize.lg,
                    fontWeight: typography.fontWeight.bold,
                    color: colors.text.primary,
                    textAlign: 'right',
                  }
                ]}>
                  {item.amount}
                </Text>
                <View style={[
                  styles.statusBadge,
                  {
                    backgroundColor: item.statusColor,
                    borderRadius: borderRadius.sm,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: spacing.xs,
                    marginTop: spacing.xs,
                  }
                ]}>
                  <Text style={[
                    styles.statusText,
                    {
                      fontSize: 10,
                      fontWeight: typography.fontWeight.semibold,
                      color: colors.text.inverse,
                      textTransform: 'uppercase',
                    }
                  ]}>
                    {item.status}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          )) : (
            <View style={[styles.emptyState, { paddingHorizontal: spacing.lg }]}>
              <Text style={[styles.emptyText, { color: colors.text.secondary, textAlign: 'center' }]}>
                No recent activity. Start by creating your first invoice!
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Period Picker Modal */}
      <Modal
        visible={showPeriodPicker}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowPeriodPicker(false)}
      >
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
          <View style={[
            styles.header,
            {
              borderBottomColor: colors.border.light,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.md,
              borderBottomWidth: 1,
            }
          ]}>
            <TouchableOpacity onPress={() => setShowPeriodPicker(false)}>
              <Ionicons name="close" size={24} color={colors.text.secondary} />
            </TouchableOpacity>
            <Text style={[
              {
                fontSize: typography.textStyles.header.fontSize,
                fontWeight: typography.textStyles.header.fontWeight,
                color: colors.text.primary,
                flex: 1,
                textAlign: 'center',
              }
            ]}>
              Select Period
            </Text>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView style={{ flex: 1 }}>
            {periodOptions.map((period) => (
              <TouchableOpacity
                key={period}
                style={[
                  {
                    backgroundColor: selectedPeriod === period ? colors.primary.light : colors.background.card,
                    borderBottomColor: colors.border.light,
                    paddingVertical: spacing.lg,
                    paddingHorizontal: spacing.lg,
                    borderBottomWidth: StyleSheet.hairlineWidth,
                  }
                ]}
                onPress={() => {
                  setSelectedPeriod(period);
                  setShowPeriodPicker(false);
                }}
              >
                <Text style={[
                  {
                    fontSize: typography.fontSize.base,
                    fontWeight: typography.fontWeight.medium,
                    color: colors.text.primary,
                  }
                ]}>
                  {period}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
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
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarImage: {
    width: 40,
    height: 40,
  },
  greeting: {},
  userName: {},
  balanceCard: {},
  balanceLabel: {},
  balanceAmount: {},
  periodSelector: {},
  periodText: {},
  chartContainer: {
    height: 60,
  },
  chartLabel: {},
  chartLine: {
    height: 2,
    marginVertical: 8,
  },
  chartValues: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  chartValue: {
    fontSize: 12,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
  },
  statLabel: {
    textAlign: 'center',
    marginBottom: 4,
  },
  statAmount: {
    textAlign: 'center',
  },
  managementGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  managementCard: {
    width: '48%',
    marginBottom: 16,
    alignItems: 'center',
  },
  managementIcon: {},
  managementTitle: {},
  managementSubtitle: {
    textAlign: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {},
  seeAllText: {},
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activityAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityName: {},
  activitySubtitle: {},
  activityRight: {
    alignItems: 'flex-end',
  },
  activityAmount: {},
  statusBadge: {},
  statusText: {},
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '500',
  },
  emptyState: {
    padding: 20,
  },
  emptyText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
});

export default DashboardScreen; 