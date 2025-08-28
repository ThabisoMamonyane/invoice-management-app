import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Alert, FlatList, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useCurrencyFormat } from '../hooks/useCurrencyFormat';
import { quotationsService, customersService, invoicesService, profileService } from '../services/dataServices';
import pdfService from '../services/pdfService';
import CreateAdvancedQuotationModal from '../components/CreateAdvancedQuotationModal';
import Button from '../components/Button';
import PDFPreviewModal from '../components/PDFPreviewModal';

const QuotationsScreen = ({ navigation }) => {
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
  const [filterStatus, setFilterStatus] = useState('All');
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingQuotation, setEditingQuotation] = useState(null);
  const [showPDFPreview, setShowPDFPreview] = useState(false);
  const [pdfUri, setPdfUri] = useState(null);
  const [previewingQuotation, setPreviewingQuotation] = useState(null);

  useEffect(() => {
    loadQuotations();
  }, []);

  const loadQuotations = async () => {
    try {
      setLoading(true);
      const { data, error } = await quotationsService.getAll();
      
      if (error) {
        Alert.alert('Error', 'Failed to load quotations');
        return;
      }

      setQuotations(data || []);

    } catch (error) {
      console.error('Error loading quotations:', error);
      Alert.alert('Error', 'Failed to load quotations');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadQuotations();
  };

  const filterOptions = ['All', 'Draft', 'Sent', 'Accepted', 'Rejected', 'Expired'];

  const getStatusColor = (status) => {
    switch (status) {
      case 'accepted':
        return colors.status.success;
      case 'sent':
        return colors.status.info;
      case 'rejected':
        return colors.status.error;
      case 'expired':
        return colors.status.overdue;
      case 'draft':
        return colors.text.disabled;
      default:
        return colors.text.secondary;
    }
  };

  const getFilteredQuotations = () => {
    if (filterStatus === 'All') {
      return quotations;
    }
    return quotations.filter(quote => quote.status === filterStatus.toLowerCase());
  };

  const filteredQuotations = getFilteredQuotations();

  const handleCreateQuotation = () => {
    setEditingQuotation(null);
    setShowCreateModal(true);
  };

  const handleEditQuotation = (quotation) => {
    setEditingQuotation(quotation);
    setShowCreateModal(true);
  };

  const handleExportPDF = async (quotation) => {
    try {
      setLoading(true);
      
      // Get user profile for PDF header
      const { data: profile } = await profileService.get();
      
      // Generate PDF
      const { uri, error } = await pdfService.generateQuotationPDF(
        quotation,
        quotation.customers,
        quotation.quotation_items || [],
        profile || {}
      );

      if (error) {
        Alert.alert('Error', 'Failed to generate PDF');
        return;
      }

      // Save PDF to device
      const fileName = `Quotation_${quotation.quote_number}_${new Date().toISOString().split('T')[0]}.pdf`;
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

  const handleSharePDF = async (quotation) => {
    try {
      setLoading(true);
      
      // Get user profile for PDF header
      const { data: profile } = await profileService.get();
      
      // Generate PDF
      const { uri, error } = await pdfService.generateQuotationPDF(
        quotation,
        quotation.customers,
        quotation.quotation_items || [],
        profile || {}
      );

      if (error) {
        Alert.alert('Error', 'Failed to generate PDF');
        return;
      }

      // Share PDF
      const fileName = `Quotation_${quotation.quote_number}_${new Date().toISOString().split('T')[0]}.pdf`;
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

  const handleDeleteQuotation = async (quotationId) => {
    Alert.alert(
      'Delete Quotation',
      'Are you sure you want to delete this quotation?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await quotationsService.delete(quotationId);
              if (error) {
                Alert.alert('Error', 'Failed to delete quotation');
              } else {
                loadQuotations();
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete quotation');
            }
          }
        }
      ]
    );
  };

  const handlePreviewQuotation = async (quotation) => {
    try {
      setLoading(true);
      
      // Customer data should already be included in the quotation object from getAll()
      const customer = quotation.customers;
      
      if (!customer) {
        Alert.alert('Error', 'Customer data not found');
        return;
      }

      // Quotation items should already be included in the quotation object from getAll()
      const quotationItems = quotation.quotation_items || [];
      
      // Get user profile for currency
      const { data: userProfile } = await profileService.get();
      
      // Generate PDF
      const pdfResult = await pdfService.generateQuotationPDF(quotation, customer, quotationItems, userProfile || {});
      
      if (pdfResult.uri && !pdfResult.error) {
        setPdfUri(pdfResult.uri);
        setPreviewingQuotation(quotation);
        setShowPDFPreview(true);
      } else {
        Alert.alert('Error', 'Failed to generate PDF preview');
      }
    } catch (error) {
      console.error('Error previewing quotation:', error);
      Alert.alert('Error', 'Failed to preview quotation');
    } finally {
      setLoading(false);
    }
  };

  const handleQuotationSaved = () => {
    loadQuotations();
  };

  const handleQuotationPress = (quotation) => {
    const actions = [
      { text: 'Export PDF', onPress: () => handleExportPDF(quotation) },
      { text: 'Share PDF', onPress: () => handleSharePDF(quotation) },
      { text: 'Cancel', style: 'cancel' },
      { text: 'Edit Quotation', onPress: () => handleEditQuotation(quotation) },
    ];

    if (quotation.status === 'accepted') {
      actions.splice(-2, 0, { text: 'Convert to Invoice', onPress: () => handleConvertToInvoice(quotation) });
    }

    if (quotation.status === 'draft') {
      actions.splice(-2, 0, { text: 'Send Quote', onPress: () => handleSendQuote(quotation) });
    }

    Alert.alert('Quotation Actions', `What would you like to do with ${quotation.quote_number}?`, actions);
  };

  const handleConvertToInvoice = async (quotation) => {
    try {
      const result = await quotationsService.convertToInvoice(quotation.id);
      
      if (result.error) {
        Alert.alert('Error', 'Failed to convert quotation to invoice');
        return;
      }

      Alert.alert(
        'Success',
        `Quotation ${quotation.quote_number} has been converted to invoice ${result.data.invoice_number}!`,
        [{ text: 'OK', onPress: () => loadQuotations() }]
      );

    } catch (error) {
      console.error('Error converting to invoice:', error);
      Alert.alert('Error', 'Failed to convert quotation to invoice');
    }
  };

  const handleSendQuote = async (quotation) => {
    Alert.alert(
      'Send Quote',
      `Send quotation ${quotation.quote_number} to customer?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send',
          onPress: async () => {
            try {
              const { error } = await quotationsService.update(quotation.id, { status: 'sent' });
              if (error) {
                Alert.alert('Error', 'Failed to send quotation');
              } else {
                Alert.alert('Success', 'Quotation sent successfully!');
                loadQuotations();
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to send quotation');
            }
          }
        }
      ]
    );
  };

  // Calculate stats
  const totalQuotations = quotations.length;
      const totalValue = quotations.reduce((sum, quote) => sum + parseFloat(quote.total_amount || 0), 0);
  const pendingQuotations = quotations.filter(q => q.status === 'sent' || q.status === 'draft').length;
  const acceptedQuotations = quotations.filter(q => q.status === 'accepted').length;

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
        <View style={[styles.loadingContainer]}>
          <Text style={[styles.loadingText, { color: colors.text.primary }]}>Loading Quotations...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 30 }}>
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
            Quotations
          </Text>
          <TouchableOpacity onPress={handleCreateQuotation}>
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
                {totalQuotations}
              </Text>
              <Text style={[
                styles.statLabel,
                {
                  fontSize: typography.fontSize.xs,
                  color: colors.text.secondary,
                  textTransform: 'uppercase',
                }
              ]}>
                Total Quotes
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
                Total Value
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
                {pendingQuotations}
              </Text>
              <Text style={[
                styles.statLabel,
                {
                  fontSize: typography.fontSize.xs,
                  color: colors.text.secondary,
                  textTransform: 'uppercase',
                }
              ]}>
                Pending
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
                  color: colors.status.success,
                }
              ]}>
                {acceptedQuotations}
              </Text>
              <Text style={[
                styles.statLabel,
                {
                  fontSize: typography.fontSize.xs,
                  color: colors.text.secondary,
                  textTransform: 'uppercase',
                }
              ]}>
                Accepted
              </Text>
            </View>
          </ScrollView>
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

        {/* Quotations List */}
        <FlatList
          data={filteredQuotations}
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
                <Ionicons name="document-text-outline" size={48} color={colors.text.secondary} />
                <Text style={[styles.emptyText, { color: colors.text.secondary, marginTop: spacing.md }]}>
                  No quotations yet. Create your first quote to get started!
                </Text>
              </View>
            )
          }
          renderItem={({ item: quotation }) => (
            <TouchableOpacity
              style={[
                styles.quotationCard,
                {
                  backgroundColor: colors.background.card,
                  borderRadius: borderRadius.lg,
                  padding: spacing.md,
                  marginBottom: spacing.sm,
                  ...shadows.sm,
                }
              ]}
              onPress={() => handleQuotationPress(quotation)}
            >
              <View style={styles.quotationHeader}>
                <View style={styles.quotationInfo}>
                  <Text style={[
                    styles.quotationNumber,
                    {
                      fontSize: typography.fontSize.lg,
                      fontWeight: typography.fontWeight.semibold,
                      color: colors.text.primary,
                    }
                  ]}>
                    {quotation.quote_number}
                  </Text>
                  <Text style={[
                    styles.customerName,
                    {
                      fontSize: typography.fontSize.sm,
                      color: colors.text.secondary,
                      marginTop: spacing.xs,
                    }
                  ]}>
                    Customer: {quotation.customers?.name || 'Unknown Customer'}
                  </Text>
                  <Text style={[
                    styles.quotationDate,
                    {
                      fontSize: typography.fontSize.xs,
                      color: colors.text.disabled,
                      marginTop: spacing.xs,
                    }
                  ]}>
                    Created: {quotation.created_at ? new Date(quotation.created_at).toLocaleDateString() : 'N/A'}
                  </Text>
                </View>
                
                <View style={styles.quotationActions}>
                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      onPress={() => handlePreviewQuotation(quotation)}
                      style={[styles.actionButton, { marginRight: spacing.sm }]}
                    >
                      <Ionicons name="eye-outline" size={16} color={colors.text.secondary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleEditQuotation(quotation)}
                      style={[styles.actionButton, { marginRight: spacing.sm }]}
                    >
                      <Ionicons name="pencil" size={16} color={colors.primary.main} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteQuotation(quotation.id)}
                      style={styles.actionButton}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.status.error} />
                    </TouchableOpacity>
                  </View>
                  <Text style={[
                    styles.quotationAmount,
                    {
                      fontSize: typography.fontSize.lg,
                      fontWeight: typography.fontWeight.bold,
                      color: colors.text.primary,
                      textAlign: 'right',
                      marginTop: spacing.xs,
                    }
                  ]}>
                    {formatAmount(quotation.total_amount || 0)}
                  </Text>
                </View>
              </View>

              <View style={[styles.quotationFooter, { marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border.light }]}>
                <View style={[
                  styles.statusBadge,
                  {
                    backgroundColor: getStatusColor(quotation.status),
                    borderRadius: borderRadius.sm,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: spacing.xs,
                  }
                ]}>
                  <Text style={[
                    styles.statusText,
                    {
                      fontSize: typography.fontSize.xs,
                      fontWeight: typography.fontWeight.semibold,
                      color: quotation.status === 'draft' ? colors.text.primary : colors.text.inverse,
                    }
                  ]}>
                    {quotation.status?.toUpperCase() || 'DRAFT'}
                  </Text>
                </View>
                
                <Text style={[
                  styles.validUntil,
                  {
                    fontSize: typography.fontSize.xs,
                    color: colors.text.secondary,
                  }
                ]}>
                  Valid until: {quotation.expiry_date ? new Date(quotation.expiry_date).toLocaleDateString() : 'N/A'}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />

        {/* Add Quotation Button */}
        <View style={[styles.createButtonContainer, { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg }]}>
          <Button
            title="Create New Quotation"
            onPress={handleCreateQuotation}
            size="large"
            style={{ width: '100%' }}
          />
        </View>

        <View style={{ paddingBottom: 100 }} />

        <CreateAdvancedQuotationModal
          visible={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onQuotationSaved={handleQuotationSaved}
          editingQuotation={editingQuotation}
        />

        <PDFPreviewModal
          visible={showPDFPreview}
          pdfUri={pdfUri}
          fileName={previewingQuotation ? `Quotation_${previewingQuotation.quote_number}.pdf` : undefined}
          documentType="Quotation"
          onClose={() => {
            setShowPDFPreview(false);
            setPdfUri(null);
            setPreviewingQuotation(null);
          }}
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
  quotationCard: {},
  quotationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  quotationInfo: {
    flex: 1,
    marginRight: 12,
  },
  quotationNumber: {},
  customerName: {},
  quotationDate: {},
  quotationActions: {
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
  quotationAmount: {},
  quotationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {},
  statusText: {},
  validUntil: {},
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

export default QuotationsScreen; 