import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { invoicesService, customersService, profileService, paymentsService } from '../services/dataServices';
import { useCurrencyFormat } from '../hooks/useCurrencyFormat';
import pdfService from '../services/pdfService';
import Button from '../components/Button';
import CreateAdvancedInvoiceModal from '../components/CreateAdvancedInvoiceModal';
import PaymentModal from '../components/PaymentModal';
import PDFPreviewModal from '../components/PDFPreviewModal';

const InvoicesScreen = ({ navigation }) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  const { user } = useAuth();
  const { formatAmount } = useCurrencyFormat();
  const [filterStatus, setFilterStatus] = useState('All');
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    paid: 0,
    outstanding: 0
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState(null);
  const [showPDFPreview, setShowPDFPreview] = useState(false);
  const [pdfUri, setPdfUri] = useState(null);
  const [previewingInvoice, setPreviewingInvoice] = useState(null);

  useEffect(() => {
    loadInvoices();
  }, []);

  const loadInvoices = async () => {
    try {
      setLoading(true);
      const { data, error } = await invoicesService.getAll();
      
      if (error) {
        Alert.alert('Error', 'Failed to load invoices');
        return;
      }

      setInvoices(data || []);
      
      // Calculate stats
      const paidInvoices = (data || []).filter(inv => inv.status === 'paid');
      const outstandingInvoices = (data || []).filter(inv => inv.status !== 'paid' && inv.status !== 'cancelled');
      
      setStats({
        paid: paidInvoices.reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0),
        outstanding: outstandingInvoices.reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0)
      });

    } catch (error) {
      console.error('Error loading invoices:', error);
      Alert.alert('Error', 'Failed to load invoices');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadInvoices();
  };

  const filterOptions = ['All', 'Sent', 'Partially Paid', 'Paid', 'Overdue'];

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'paid':
        return colors.status.success;
      case 'partially_paid':
        return colors.status.warning;
      case 'pending':
      case 'sent':
        return colors.status.pending;
      case 'overdue':
        return colors.status.error;
      case 'draft':
        return colors.text.disabled;
      default:
        return colors.text.secondary;
    }
  };

  const filteredInvoices = filterStatus === 'All' 
    ? invoices 
    : invoices.filter(invoice => {
        if (filterStatus === 'Partially Paid') {
          return invoice.status?.toLowerCase() === 'partially_paid';
        }
        return invoice.status?.toLowerCase() === filterStatus.toLowerCase();
      });

  const handleCreateInvoice = () => {
    setEditingInvoice(null);
    setShowCreateModal(true);
  };

  const handleEditInvoice = (invoice) => {
    setEditingInvoice(invoice);
    setShowCreateModal(true);
  };

  const handleInvoiceCreated = () => {
    loadInvoices(); // Refresh the list
  };

  const handleInvoicePress = (invoice) => {
    const actions = [
      {
        text: 'View Details',
        onPress: () => showInvoiceDetails(invoice),
      },
      {
        text: 'Record Payment',
        onPress: () => handleRecordPayment(invoice),
      },
      {
        text: 'Update Status',
        onPress: () => handleUpdateStatus(invoice),
      },
      {
        text: 'Export PDF',
        onPress: () => handleExportPDF(invoice),
      },
      {
        text: 'Share PDF',
        onPress: () => handleSharePDF(invoice),
      },
      {
        text: 'Cancel',
        style: 'cancel',
      },
    ];

    Alert.alert('Invoice Actions', `What would you like to do with ${invoice.invoice_number}?`, actions);
  };

  const showInvoiceDetails = (invoice) => {
    Alert.alert(
      'Invoice Details',
      `Invoice: ${invoice.invoice_number}\nCustomer: ${invoice.customers?.name || 'Unknown'}\nAmount: ${formatAmount(invoice.total_amount || 0)}\nStatus: ${invoice.status}`
    );
  };

  const handleRecordPayment = (invoice) => {
    if (invoice.status === 'paid') {
      Alert.alert('Notice', 'This invoice is already fully paid.');
      return;
    }
    
    setSelectedInvoiceForPayment(invoice);
    setShowPaymentModal(true);
  };

  const handlePaymentRecorded = async (paymentData, invoiceUpdate) => {
    try {
      // Create payment record
      const { error: paymentError } = await paymentsService.create(paymentData);
      
      if (paymentError) {
        Alert.alert('Error', 'Failed to record payment');
        return;
      }

      // Update invoice with new paid amount and status
      const { error: invoiceError } = await invoicesService.update(
        paymentData.invoice_id, 
        invoiceUpdate
      );

      if (invoiceError) {
        Alert.alert('Error', 'Payment recorded but failed to update invoice');
        return;
      }

      Alert.alert('Success', 'Payment recorded successfully!');
      loadInvoices(); // Refresh the list
      setShowPaymentModal(false);
      setSelectedInvoiceForPayment(null);

    } catch (error) {
      console.error('Error handling payment:', error);
      Alert.alert('Error', 'Failed to record payment');
    }
  };

  const handleUpdateStatus = (invoice) => {
    const statusOptions = [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Mark as Sent', onPress: () => updateInvoiceStatus(invoice.id, 'sent') },
      { text: 'Mark as Paid', onPress: () => updateInvoiceStatus(invoice.id, 'paid') },
      { text: 'Mark as Overdue', onPress: () => updateInvoiceStatus(invoice.id, 'overdue') },
    ];

    // Don't show "Mark as Sent" if already sent
    if (invoice.status === 'sent') {
      statusOptions.splice(1, 1);
    }
    
    // Don't show "Mark as Paid" if already paid
    if (invoice.status === 'paid') {
      statusOptions.splice(invoice.status === 'sent' ? 1 : 2, 1);
    }

    Alert.alert(
      'Update Invoice Status',
      `Current status: ${invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}\n\nSelect new status:`,
      statusOptions
    );
  };

  const updateInvoiceStatus = async (invoiceId, newStatus) => {
    try {
      setLoading(true);
      
      const { error } = await invoicesService.update(invoiceId, { status: newStatus });
      
      if (error) {
        Alert.alert('Error', 'Failed to update invoice status');
        return;
      }

      Alert.alert('Success', `Invoice status updated to ${newStatus}`);
      loadInvoices(); // Refresh the list
    } catch (error) {
      console.error('Error updating invoice status:', error);
      Alert.alert('Error', 'Failed to update invoice status');
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = async (invoice) => {
    try {
      setLoading(true);
      
      // Get user profile for PDF header
      const { data: profile } = await profileService.get();
      
      // Generate PDF
      const { uri, error } = await pdfService.generateInvoicePDF(
        invoice,
        invoice.customers,
        invoice.invoice_items || [],
        profile || {}
      );

      if (error) {
        Alert.alert('Error', 'Failed to generate PDF');
        return;
      }

      // Save PDF to device
      const fileName = `Invoice_${invoice.invoice_number}_${new Date().toISOString().split('T')[0]}.pdf`;
      const { success, error: saveError } = await pdfService.savePDF(uri, fileName);

      if (success) {
        Alert.alert('Success', `PDF saved successfully as ${fileName}`);
      } else {
        Alert.alert('Error', 'Failed to save PDF');
      }
    } catch (error) {
      console.error('Error exporting PDF:', error);
      Alert.alert('Error', 'Failed to export PDF');
    } finally {
      setLoading(false);
    }
  };

  const handleSharePDF = async (invoice) => {
    try {
      setLoading(true);
      
      // Get user profile for PDF header
      const { data: profile } = await profileService.get();
      
      // Generate PDF
      const { uri, error } = await pdfService.generateInvoicePDF(
        invoice,
        invoice.customers,
        invoice.invoice_items || [],
        profile || {}
      );

      if (error) {
        Alert.alert('Error', 'Failed to generate PDF');
        return;
      }

      // Share PDF
      const fileName = `Invoice_${invoice.invoice_number}_${new Date().toISOString().split('T')[0]}.pdf`;
      const { success, error: shareError } = await pdfService.sharePDF(uri, fileName);

      if (!success && shareError) {
        Alert.alert('Error', 'Failed to share PDF');
      }
    } catch (error) {
      console.error('Error sharing PDF:', error);
      Alert.alert('Error', 'Failed to share PDF');
    } finally {
      setLoading(false);
    }
  };

  const handlePreviewInvoice = async (invoice) => {
    try {
      setLoading(true);
      
      // Customer data should already be included in the invoice object from getAll()
      const customer = invoice.customers;
      
      if (!customer) {
        Alert.alert('Error', 'Customer data not found');
        return;
      }

      // Invoice items should already be included in the invoice object from getAll()
      const invoiceItems = invoice.invoice_items || [];
      
      // Get user profile for currency
      const { data: userProfile } = await profileService.get();
      
      // Generate PDF
      const pdfResult = await pdfService.generateInvoicePDF(invoice, customer, invoiceItems, userProfile || {});
      
      if (pdfResult.uri && !pdfResult.error) {
        setPdfUri(pdfResult.uri);
        setPreviewingInvoice(invoice);
        setShowPDFPreview(true);
      } else {
        Alert.alert('Error', 'Failed to generate PDF preview');
      }
    } catch (error) {
      console.error('Error previewing invoice:', error);
      Alert.alert('Error', 'Failed to preview invoice');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteInvoice = async (invoiceId) => {
    Alert.alert(
      'Delete Invoice',
      'Are you sure you want to delete this invoice?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await invoicesService.delete(invoiceId);
              if (error) {
                Alert.alert('Error', 'Failed to delete invoice');
              } else {
                loadInvoices(); // Refresh the list
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete invoice');
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
        <View style={[styles.loadingContainer]}>
          <Text style={[styles.loadingText, { color: colors.text.primary }]}>Loading Invoices...</Text>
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
          <Text style={[
            styles.headerTitle,
            {
              fontSize: typography.textStyles.header.fontSize,
              fontWeight: typography.textStyles.header.fontWeight,
              color: colors.text.primary,
            }
          ]}>
            Invoices
          </Text>
          <TouchableOpacity onPress={handleCreateInvoice}>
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
                  color: colors.status.success,
                }
              ]}>
                                        {formatAmount(stats.paid)}
              </Text>
              <Text style={[
                styles.statLabel,
                {
                  fontSize: typography.fontSize.xs,
                  color: colors.text.secondary,
                  textTransform: 'uppercase',
                }
              ]}>
                Paid This Month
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
                  color: colors.status.warning,
                }
              ]}>
                                        {formatAmount(stats.outstanding)}
              </Text>
              <Text style={[
                styles.statLabel,
                {
                  fontSize: typography.fontSize.xs,
                  color: colors.text.secondary,
                  textTransform: 'uppercase',
                }
              ]}>
                Outstanding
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
                      backgroundColor: filterStatus === option ? colors.primary.main : colors.background.card,
                      borderRadius: borderRadius.lg,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                      marginRight: spacing.sm,
                    }
                  ]}
                  onPress={() => setFilterStatus(option)}
                >
                  <Text style={[
                    styles.filterTabText,
                    {
                      fontSize: typography.fontSize.sm,
                      fontWeight: typography.fontWeight.medium,
                      color: filterStatus === option ? colors.text.inverse : colors.text.primary,
                    }
                  ]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Invoices List */}
        <View style={[styles.invoicesList, { paddingHorizontal: spacing.lg }]}>
          {filteredInvoices.length > 0 ? filteredInvoices.map((invoice) => (
            <TouchableOpacity
              key={invoice.id}
              style={[
                styles.invoiceCard,
                {
                  backgroundColor: colors.background.card,
                  borderRadius: borderRadius.lg,
                  padding: spacing.md,
                  marginBottom: spacing.sm,
                  ...shadows.sm,
                }
              ]}
              onPress={() => handleInvoicePress(invoice)}
            >
              <View style={styles.invoiceHeader}>
                <View style={styles.invoiceInfo}>
                  <Text style={[
                    styles.invoiceNumber,
                    {
                      fontSize: typography.fontSize.lg,
                      fontWeight: typography.fontWeight.semibold,
                      color: colors.text.primary,
                    }
                  ]}>
                    {invoice.invoice_number}
                  </Text>
                  <Text style={[
                    styles.customerName,
                    {
                      fontSize: typography.fontSize.sm,
                      color: colors.text.secondary,
                      marginTop: spacing.xs,
                    }
                  ]}>
                    {invoice.customers?.name || 'Unknown Customer'}
                  </Text>
                </View>
                
                <View style={styles.invoiceAmount}>
                  <Text style={[
                    styles.amount,
                    {
                      fontSize: typography.fontSize.xl,
                      fontWeight: typography.fontWeight.bold,
                      color: colors.text.primary,
                      textAlign: 'right',
                    }
                  ]}>
                                          {formatAmount(invoice.total_amount || 0)}
                  </Text>
                  <View style={styles.invoiceActions}>
                    <View style={[
                      styles.statusBadge,
                      {
                        backgroundColor: getStatusColor(invoice.status),
                        borderRadius: borderRadius.sm,
                        paddingHorizontal: spacing.sm,
                        paddingVertical: spacing.xs,
                        marginTop: spacing.xs,
                        marginRight: spacing.sm,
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
                        {invoice.status}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handlePreviewInvoice(invoice)}
                      style={[styles.previewButton, { padding: spacing.xs, marginRight: spacing.sm }]}
                    >
                      <Ionicons name="eye-outline" size={16} color={colors.text.secondary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleEditInvoice(invoice)}
                      style={[styles.editButton, { padding: spacing.xs, marginRight: spacing.sm }]}
                    >
                      <Ionicons name="pencil" size={16} color={colors.primary.main} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteInvoice(invoice.id)}
                      style={[styles.deleteButton, { padding: spacing.xs }]}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.status.error} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View style={[styles.invoiceFooter, { marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border.light }]}>
                <Text style={[
                  styles.dateText,
                  {
                    fontSize: typography.fontSize.xs,
                    color: colors.text.secondary,
                  }
                ]}>
                  Issue: {invoice.issue_date ? new Date(invoice.issue_date).toLocaleDateString() : new Date(invoice.created_at).toLocaleDateString()}
                </Text>
                <Text style={[
                  styles.dateText,
                  {
                    fontSize: typography.fontSize.xs,
                    color: colors.text.secondary,
                  }
                ]}>
                  Due: {invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : 'No due date'}
                </Text>
              </View>
            </TouchableOpacity>
          )) : (
            <View style={[styles.emptyState, { paddingVertical: spacing.xl * 2 }]}>
              <Ionicons name="document-text-outline" size={48} color={colors.text.secondary} />
              <Text style={[styles.emptyText, { color: colors.text.secondary, marginTop: spacing.md }]}>
                No invoices yet. Create your first invoice to get started!
              </Text>
            </View>
          )}
        </View>

        {/* Create Invoice Button */}
        <View style={[styles.createButtonContainer, { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg }]}>
          <Button
            title="Create New Invoice"
            onPress={handleCreateInvoice}
            size="large"
            style={{ width: '100%' }}
          />
        </View>

        <View style={{ paddingBottom: 100 }} />
      </ScrollView>

      <CreateAdvancedInvoiceModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onInvoiceSaved={handleInvoiceCreated}
        editingInvoice={editingInvoice}
      />

      <PaymentModal
        visible={showPaymentModal}
        onClose={() => {
          setShowPaymentModal(false);
          setSelectedInvoiceForPayment(null);
        }}
        invoice={selectedInvoiceForPayment}
        onPaymentRecorded={handlePaymentRecorded}
      />

      <PDFPreviewModal
        visible={showPDFPreview}
        pdfUri={pdfUri}
        fileName={previewingInvoice ? `Invoice_${previewingInvoice.invoice_number}.pdf` : undefined}
        documentType="Invoice"
        onClose={() => {
          setShowPDFPreview(false);
          setPdfUri(null);
          setPreviewingInvoice(null);
        }}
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
    gap: 12,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
  },
  statValue: {
    textAlign: 'center',
    marginBottom: 4,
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
  invoicesList: {},
  invoiceCard: {},
  invoiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  invoiceInfo: {
    flex: 1,
  },
  invoiceNumber: {},
  customerName: {},
  invoiceAmount: {
    alignItems: 'flex-end',
  },
  amount: {},
  invoiceActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {},
  statusText: {},
  previewButton: {
    borderRadius: 4,
  },
  editButton: {
    borderRadius: 4,
  },
  deleteButton: {
    borderRadius: 4,
  },
  invoiceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dateText: {},
  createButtonContainer: {},
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default InvoicesScreen; 