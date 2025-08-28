import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, RefreshControl, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { spacing } from '../theme/spacing';
import { useAuth } from '../context/AuthContext';
import { useCurrencyFormat } from '../hooks/useCurrencyFormat';
import { invoicesService, customersService, itemsService, quotationsService } from '../services/dataServices';

const { width } = Dimensions.get('window');

const AnalyticsScreen = ({ navigation }) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  const { user } = useAuth();
  const { formatAmount, formatAmountCompact } = useCurrencyFormat();

  const [analytics, setAnalytics] = useState({
    totalRevenue: 0,
    monthlyRevenue: 0,
    totalInvoices: 0,
    paidInvoices: 0,
    overdue: 0,
    avgInvoiceValue: 0,
    totalCustomers: 0,
    activeCustomers: 0,
    totalItems: 0,
    lowStockItems: 0,
    quotationConversionRate: 0,
    revenueGrowth: 0,
    monthlyData: [],
    topCustomers: [],
    topItems: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('This Month');

  const periods = ['This Month', 'Last 3 Months', 'Last 6 Months', 'This Year'];

  useEffect(() => {
    loadAnalytics();
  }, [selectedPeriod]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);

      // Load all data in parallel
      const [invoicesResult, customersResult, itemsResult, quotationsResult] = await Promise.all([
        invoicesService.getAll(),
        customersService.getAll(),
        itemsService.getAll(),
        quotationsService.getAll(),
      ]);

      const invoices = invoicesResult.data || [];
      const customers = customersResult.data || [];
      const items = itemsResult.data || [];
      const quotations = quotationsResult.data || [];

      // Calculate analytics
      const calculatedAnalytics = calculateAnalytics(invoices, customers, items, quotations);
      setAnalytics(calculatedAnalytics);

    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const calculateAnalytics = (invoices, customers, items, quotations) => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    // Filter invoices by period
    const getDateRange = () => {
      switch (selectedPeriod) {
        case 'This Month':
          return { start: startOfMonth, end: now };
        case 'Last 3 Months':
          return { start: new Date(now.getFullYear(), now.getMonth() - 3, 1), end: now };
        case 'Last 6 Months':
          return { start: new Date(now.getFullYear(), now.getMonth() - 6, 1), end: now };
        case 'This Year':
          return { start: new Date(now.getFullYear(), 0, 1), end: now };
        default:
          return { start: startOfMonth, end: now };
      }
    };

    const { start, end } = getDateRange();
    const periodInvoices = invoices.filter(inv => {
      const invDate = new Date(inv.created_at);
      return invDate >= start && invDate <= end;
    });

    // Current month invoices
    const currentMonthInvoices = invoices.filter(inv => {
      const invDate = new Date(inv.created_at);
      return invDate >= startOfMonth;
    });

    // Last month invoices for growth calculation
    const lastMonthInvoices = invoices.filter(inv => {
      const invDate = new Date(inv.created_at);
      return invDate >= startOfLastMonth && invDate <= endOfLastMonth;
    });

    // Revenue calculations
    const totalRevenue = periodInvoices
      .filter(inv => inv.status === 'paid')
      .reduce((sum, inv) => sum + parseFloat(inv.total_amount || 0), 0);

    const monthlyRevenue = currentMonthInvoices
      .filter(inv => inv.status === 'paid')
      .reduce((sum, inv) => sum + parseFloat(inv.total_amount || 0), 0);

    const lastMonthRevenue = lastMonthInvoices
      .filter(inv => inv.status === 'paid')
      .reduce((sum, inv) => sum + parseFloat(inv.total_amount || 0), 0);

    const revenueGrowth = lastMonthRevenue > 0 
      ? ((monthlyRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 
      : 0;

    // Invoice statistics
    const totalInvoices = periodInvoices.length;
    const paidInvoices = periodInvoices.filter(inv => inv.status === 'paid').length;
    const overdueInvoices = periodInvoices.filter(inv => {
      const dueDate = new Date(inv.due_date);
      return inv.status !== 'paid' && dueDate < now;
    }).length;

    const avgInvoiceValue = totalInvoices > 0 ? totalRevenue / paidInvoices : 0;

    // Customer analytics
    const activeCustomers = customers.filter(c => c.status === 'active').length;

    // Items analytics
    const lowStockItems = items.filter(item => {
      const quantity = parseFloat(item.quantity || 0);
      const minStock = parseFloat(item.min_stock || 0);
      return minStock > 0 && quantity <= minStock;
    }).length;

    // Quotation conversion rate
    const acceptedQuotations = quotations.filter(q => q.status === 'accepted').length;
    const quotationConversionRate = quotations.length > 0 
      ? (acceptedQuotations / quotations.length) * 100 
      : 0;

    // Top customers by revenue
    const customerRevenue = {};
    periodInvoices
      .filter(inv => inv.status === 'paid')
      .forEach(inv => {
        const customerId = inv.customer_id;
        const customerName = inv.customers?.name || 'Unknown Customer';
        if (!customerRevenue[customerId]) {
          customerRevenue[customerId] = { name: customerName, revenue: 0, invoices: 0 };
        }
        customerRevenue[customerId].revenue += parseFloat(inv.total_amount || 0);
        customerRevenue[customerId].invoices += 1;
      });

    const topCustomers = Object.values(customerRevenue)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // Monthly revenue data for chart
    const monthlyData = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      
      const monthRevenue = invoices
        .filter(inv => {
          const invDate = new Date(inv.created_at);
          return inv.status === 'paid' && invDate >= monthStart && invDate <= monthEnd;
        })
        .reduce((sum, inv) => sum + parseFloat(inv.total_amount || 0), 0);

      monthlyData.push({
        month: date.toLocaleDateString('en', { month: 'short' }),
        revenue: monthRevenue,
      });
    }

    return {
      totalRevenue,
      monthlyRevenue,
      totalInvoices,
      paidInvoices,
      overdue: overdueInvoices,
      avgInvoiceValue,
      totalCustomers: customers.length,
      activeCustomers,
      totalItems: items.length,
      lowStockItems,
      quotationConversionRate,
      revenueGrowth,
      monthlyData,
      topCustomers,
    };
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadAnalytics();
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: colors.text.primary }]}>Loading Analytics...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <ScrollView 
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ paddingTop: 30 }}
      >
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
            Analytics & Reports
          </Text>
        </View>

        {/* Period Selector */}
        <View style={[styles.periodSelector, { paddingHorizontal: spacing.lg, marginBottom: spacing.lg }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.periodTabs}>
              {periods.map((period) => (
                <TouchableOpacity
                  key={period}
                  style={[
                    styles.periodTab,
                    {
                      backgroundColor: selectedPeriod === period ? colors.primary.main : colors.background.card,
                      borderRadius: borderRadius.lg,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                      marginRight: spacing.sm,
                    }
                  ]}
                  onPress={() => setSelectedPeriod(period)}
                >
                  <Text style={[
                    styles.periodTabText,
                    {
                      fontSize: typography.fontSize.sm,
                      fontWeight: typography.fontWeight.medium,
                      color: selectedPeriod === period ? colors.text.inverse : colors.text.primary,
                    }
                  ]}>
                    {period}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Key Metrics */}
        <View style={[styles.metricsContainer, { paddingHorizontal: spacing.lg, marginBottom: spacing.lg }]}>
          <Text style={[
            styles.sectionTitle,
            {
              fontSize: typography.fontSize.lg,
              fontWeight: typography.fontWeight.semibold,
              color: colors.text.primary,
              marginBottom: spacing.md,
            }
          ]}>
            Key Metrics
          </Text>

          <View style={styles.metricsGrid}>
            {/* Revenue Card */}
            <View style={[
              styles.metricCard,
              {
                backgroundColor: colors.background.card,
                borderRadius: borderRadius.lg,
                padding: spacing.md,
                marginBottom: spacing.sm,
                ...shadows.sm,
              }
            ]}>
              <View style={styles.metricHeader}>
                <Ionicons name="trending-up" size={24} color={colors.status.success} />
                <Text style={[
                  styles.metricValue,
                  {
                    fontSize: typography.fontSize.xl,
                    fontWeight: typography.fontWeight.bold,
                    color: colors.text.primary,
                  }
                ]}>
                  {formatAmountCompact(analytics.totalRevenue)}
                </Text>
              </View>
              <Text style={[
                styles.metricLabel,
                {
                  fontSize: typography.fontSize.sm,
                  color: colors.text.secondary,
                  marginTop: spacing.xs,
                }
              ]}>
                Total Revenue ({selectedPeriod})
              </Text>
              {analytics.revenueGrowth !== 0 && (
                <View style={[styles.growthIndicator, { marginTop: spacing.xs }]}>
                  <Ionicons 
                    name={analytics.revenueGrowth > 0 ? "arrow-up" : "arrow-down"} 
                    size={12} 
                    color={analytics.revenueGrowth > 0 ? colors.status.success : colors.status.error} 
                  />
                  <Text style={[
                    styles.growthText,
                    {
                      fontSize: typography.fontSize.xs,
                      color: analytics.revenueGrowth > 0 ? colors.status.success : colors.status.error,
                      marginLeft: spacing.xs,
                    }
                  ]}>
                    {Math.abs(analytics.revenueGrowth).toFixed(1)}% vs last month
                  </Text>
                </View>
              )}
            </View>

            {/* Other Metrics */}
            <View style={styles.smallMetricsRow}>
              <View style={[
                styles.smallMetricCard,
                {
                  backgroundColor: colors.background.card,
                  borderRadius: borderRadius.lg,
                  padding: spacing.md,
                  flex: 1,
                  marginRight: spacing.xs,
                  ...shadows.sm,
                }
              ]}>
                <Text style={[
                  styles.smallMetricValue,
                  {
                    fontSize: typography.fontSize.lg,
                    fontWeight: typography.fontWeight.bold,
                    color: colors.primary.main,
                  }
                ]}>
                  {analytics.paidInvoices}
                </Text>
                <Text style={[
                  styles.smallMetricLabel,
                  {
                    fontSize: typography.fontSize.xs,
                    color: colors.text.secondary,
                    marginTop: spacing.xs,
                  }
                ]}>
                  Paid Invoices
                </Text>
              </View>

              <View style={[
                styles.smallMetricCard,
                {
                  backgroundColor: colors.background.card,
                  borderRadius: borderRadius.lg,
                  padding: spacing.md,
                  flex: 1,
                  marginLeft: spacing.xs,
                  ...shadows.sm,
                }
              ]}>
                <Text style={[
                  styles.smallMetricValue,
                  {
                    fontSize: typography.fontSize.lg,
                    fontWeight: typography.fontWeight.bold,
                    color: analytics.overdue > 0 ? colors.status.error : colors.status.success,
                  }
                ]}>
                  {analytics.overdue}
                </Text>
                <Text style={[
                  styles.smallMetricLabel,
                  {
                    fontSize: typography.fontSize.xs,
                    color: colors.text.secondary,
                    marginTop: spacing.xs,
                  }
                ]}>
                  Overdue
                </Text>
              </View>
            </View>

            <View style={styles.smallMetricsRow}>
              <View style={[
                styles.smallMetricCard,
                {
                  backgroundColor: colors.background.card,
                  borderRadius: borderRadius.lg,
                  padding: spacing.md,
                  flex: 1,
                  marginRight: spacing.xs,
                  ...shadows.sm,
                }
              ]}>
                <Text style={[
                  styles.smallMetricValue,
                  {
                    fontSize: typography.fontSize.lg,
                    fontWeight: typography.fontWeight.bold,
                    color: colors.text.primary,
                  }
                ]}>
                  {formatAmountCompact(analytics.avgInvoiceValue)}
                </Text>
                <Text style={[
                  styles.smallMetricLabel,
                  {
                    fontSize: typography.fontSize.xs,
                    color: colors.text.secondary,
                    marginTop: spacing.xs,
                  }
                ]}>
                  Avg Invoice Value
                </Text>
              </View>

              <View style={[
                styles.smallMetricCard,
                {
                  backgroundColor: colors.background.card,
                  borderRadius: borderRadius.lg,
                  padding: spacing.md,
                  flex: 1,
                  marginLeft: spacing.xs,
                  ...shadows.sm,
                }
              ]}>
                <Text style={[
                  styles.smallMetricValue,
                  {
                    fontSize: typography.fontSize.lg,
                    fontWeight: typography.fontWeight.bold,
                    color: colors.status.info,
                  }
                ]}>
                  {analytics.quotationConversionRate.toFixed(1)}%
                </Text>
                <Text style={[
                  styles.smallMetricLabel,
                  {
                    fontSize: typography.fontSize.xs,
                    color: colors.text.secondary,
                    marginTop: spacing.xs,
                  }
                ]}>
                  Quote Conversion
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Revenue Chart */}
        <View style={[styles.chartContainer, { paddingHorizontal: spacing.lg, marginBottom: spacing.lg }]}>
          <Text style={[
            styles.sectionTitle,
            {
              fontSize: typography.fontSize.lg,
              fontWeight: typography.fontWeight.semibold,
              color: colors.text.primary,
              marginBottom: spacing.md,
            }
          ]}>
            Revenue Trend (Last 6 Months)
          </Text>

          <View style={[
            styles.chart,
            {
              backgroundColor: colors.background.card,
              borderRadius: borderRadius.lg,
              padding: spacing.md,
              ...shadows.sm,
            }
          ]}>
            <View style={styles.chartBars}>
              {analytics.monthlyData.map((data, index) => {
                const maxRevenue = Math.max(...analytics.monthlyData.map(d => d.revenue));
                const height = maxRevenue > 0 ? (data.revenue / maxRevenue) * 120 : 0;
                
                return (
                  <View key={index} style={styles.chartBarContainer}>
                    <View style={[
                      styles.chartBar,
                      {
                        height: height,
                        backgroundColor: colors.primary.main,
                        borderRadius: borderRadius.sm,
                      }
                    ]} />
                    <Text style={[
                      styles.chartBarLabel,
                      {
                        fontSize: typography.fontSize.xs,
                        color: colors.text.secondary,
                        marginTop: spacing.xs,
                        textAlign: 'center',
                      }
                    ]}>
                      {data.month}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {/* Top Customers */}
        {analytics.topCustomers.length > 0 && (
          <View style={[styles.topCustomersContainer, { paddingHorizontal: spacing.lg, marginBottom: spacing.lg }]}>
            <Text style={[
              styles.sectionTitle,
              {
                fontSize: typography.fontSize.lg,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text.primary,
                marginBottom: spacing.md,
              }
            ]}>
              Top Customers by Revenue
            </Text>

            <View style={[
              styles.topCustomersList,
              {
                backgroundColor: colors.background.card,
                borderRadius: borderRadius.lg,
                padding: spacing.md,
                ...shadows.sm,
              }
            ]}>
              {analytics.topCustomers.map((customer, index) => (
                <View key={index} style={[
                  styles.topCustomerItem,
                  {
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: spacing.sm,
                    borderBottomWidth: index < analytics.topCustomers.length - 1 ? 1 : 0,
                    borderBottomColor: colors.border.light,
                  }
                ]}>
                  <View style={styles.customerInfo}>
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
                    <Text style={[
                      styles.customerInvoices,
                      {
                        fontSize: typography.fontSize.sm,
                        color: colors.text.secondary,
                        marginTop: spacing.xs,
                      }
                    ]}>
                      {customer.invoices} invoice{customer.invoices !== 1 ? 's' : ''}
                    </Text>
                  </View>
                  <Text style={[
                    styles.customerRevenue,
                    {
                      fontSize: typography.fontSize.base,
                      fontWeight: typography.fontWeight.semibold,
                      color: colors.primary.main,
                    }
                  ]}>
                    {formatAmountCompact(customer.revenue)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Business Health */}
        <View style={[styles.healthContainer, { paddingHorizontal: spacing.lg, marginBottom: spacing.lg }]}>
          <Text style={[
            styles.sectionTitle,
            {
              fontSize: typography.fontSize.lg,
              fontWeight: typography.fontWeight.semibold,
              color: colors.text.primary,
              marginBottom: spacing.md,
            }
          ]}>
            Business Health
          </Text>

          <View style={styles.healthItems}>
            <View style={[
              styles.healthItem,
              {
                backgroundColor: colors.background.card,
                borderRadius: borderRadius.lg,
                padding: spacing.md,
                marginBottom: spacing.sm,
                flexDirection: 'row',
                alignItems: 'center',
                ...shadows.sm,
              }
            ]}>
              <Ionicons name="people" size={24} color={colors.status.info} />
              <View style={[styles.healthItemInfo, { marginLeft: spacing.md, flex: 1 }]}>
                <Text style={[
                  styles.healthItemTitle,
                  {
                    fontSize: typography.fontSize.base,
                    fontWeight: typography.fontWeight.medium,
                    color: colors.text.primary,
                  }
                ]}>
                  Active Customers
                </Text>
                <Text style={[
                  styles.healthItemValue,
                  {
                    fontSize: typography.fontSize.sm,
                    color: colors.text.secondary,
                    marginTop: spacing.xs,
                  }
                ]}>
                  {analytics.activeCustomers} of {analytics.totalCustomers} customers
                </Text>
              </View>
              <Text style={[
                styles.healthItemPercentage,
                {
                  fontSize: typography.fontSize.lg,
                  fontWeight: typography.fontWeight.bold,
                  color: colors.status.info,
                }
              ]}>
                {analytics.totalCustomers > 0 ? ((analytics.activeCustomers / analytics.totalCustomers) * 100).toFixed(0) : 0}%
              </Text>
            </View>

            <View style={[
              styles.healthItem,
              {
                backgroundColor: colors.background.card,
                borderRadius: borderRadius.lg,
                padding: spacing.md,
                marginBottom: spacing.sm,
                flexDirection: 'row',
                alignItems: 'center',
                ...shadows.sm,
              }
            ]}>
              <Ionicons name="cube" size={24} color={analytics.lowStockItems > 0 ? colors.status.warning : colors.status.success} />
              <View style={[styles.healthItemInfo, { marginLeft: spacing.md, flex: 1 }]}>
                <Text style={[
                  styles.healthItemTitle,
                  {
                    fontSize: typography.fontSize.base,
                    fontWeight: typography.fontWeight.medium,
                    color: colors.text.primary,
                  }
                ]}>
                  Inventory Status
                </Text>
                <Text style={[
                  styles.healthItemValue,
                  {
                    fontSize: typography.fontSize.sm,
                    color: colors.text.secondary,
                    marginTop: spacing.xs,
                  }
                ]}>
                  {analytics.lowStockItems} low stock item{analytics.lowStockItems !== 1 ? 's' : ''}
                </Text>
              </View>
              <Text style={[
                styles.healthItemStatus,
                {
                  fontSize: typography.fontSize.sm,
                  fontWeight: typography.fontWeight.semibold,
                  color: analytics.lowStockItems > 0 ? colors.status.warning : colors.status.success,
                }
              ]}>
                {analytics.lowStockItems > 0 ? 'Attention' : 'Good'}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ paddingBottom: 100 }} />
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
    alignItems: 'center',
  },
  headerTitle: {},
  periodSelector: {},
  periodTabs: {
    flexDirection: 'row',
  },
  periodTab: {},
  periodTabText: {},
  metricsContainer: {},
  sectionTitle: {},
  metricsGrid: {},
  metricCard: {},
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricValue: {},
  metricLabel: {},
  growthIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  growthText: {},
  smallMetricsRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
  },
  smallMetricCard: {},
  smallMetricValue: {},
  smallMetricLabel: {},
  chartContainer: {},
  chart: {},
  chartBars: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 140,
  },
  chartBarContainer: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 2,
  },
  chartBar: {
    width: '80%',
    minHeight: 4,
  },
  chartBarLabel: {},
  topCustomersContainer: {},
  topCustomersList: {},
  topCustomerItem: {},
  customerInfo: {
    flex: 1,
  },
  customerName: {},
  customerInvoices: {},
  customerRevenue: {},
  healthContainer: {},
  healthItems: {},
  healthItem: {},
  healthItemInfo: {},
  healthItemTitle: {},
  healthItemValue: {},
  healthItemPercentage: {},
  healthItemStatus: {},
});

export default AnalyticsScreen; 