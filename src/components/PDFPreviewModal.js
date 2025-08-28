import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system';
import { useTheme } from '../context/ThemeContext';
import pdfService from '../services/pdfService';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const PDFPreviewModal = ({ 
  visible, 
  onClose, 
  pdfUri, 
  fileName, 
  documentType = 'Document' 
}) => {
  const { colors, typography, spacing, borderRadius } = useTheme();
  const [pdfData, setPdfData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Convert PDF file to base64 data URL for WebView
  useEffect(() => {
    const loadPDFData = async () => {
      if (!pdfUri || !visible) {
        setPdfData(null);
        return;
      }

      try {
        setLoading(true);
        console.log('Loading PDF from URI:', pdfUri);
        
        // Read the file as base64
        const base64 = await FileSystem.readAsStringAsync(pdfUri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        
        // Create data URL for WebView
        const dataUrl = `data:application/pdf;base64,${base64}`;
        setPdfData(dataUrl);
        console.log('PDF converted to base64 data URL successfully');
        
      } catch (error) {
        console.error('Error loading PDF data:', error);
        Alert.alert('Error', 'Failed to load PDF for preview');
        setPdfData(null);
      } finally {
        setLoading(false);
      }
    };

    loadPDFData();
  }, [pdfUri, visible]);

  // Clean up when modal closes
  useEffect(() => {
    if (!visible) {
      setPdfData(null);
      setLoading(false);
    }
  }, [visible]);

  const handleShare = async () => {
    if (!pdfUri) {
      Alert.alert('Error', 'No PDF to share');
      return;
    }

    try {
      await pdfService.sharePDF(pdfUri, fileName || `${documentType}_${Date.now()}.pdf`);
    } catch (error) {
      console.error('Error sharing PDF:', error);
      Alert.alert('Error', 'Failed to share PDF');
    }
  };

  const handleSave = async () => {
    if (!pdfUri) {
      Alert.alert('Error', 'No PDF to save');
      return;
    }

    try {
      const { success, error } = await pdfService.savePDF(pdfUri, fileName);
      if (success) {
        Alert.alert('Success', `${documentType} saved successfully as ${fileName}`);
      } else {
        Alert.alert('Error', 'Failed to save PDF');
      }
    } catch (error) {
      console.error('Error saving PDF:', error);
      Alert.alert('Error', 'Failed to save PDF');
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
            {documentType} Preview
          </Text>
          
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={handleShare}
              style={[
                styles.actionButton,
                {
                  backgroundColor: colors.primary.main,
                  borderRadius: borderRadius.md,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xs,
                  marginRight: spacing.sm,
                }
              ]}
            >
              <Ionicons name="share-outline" size={16} color={colors.text.inverse} />
              <Text style={[
                styles.actionButtonText,
                {
                  fontSize: typography.fontSize.sm,
                  fontWeight: typography.fontWeight.medium,
                  color: colors.text.inverse,
                  marginLeft: spacing.xs,
                }
              ]}>
                Share
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSave}
              style={[
                styles.actionButton,
                {
                  backgroundColor: colors.secondary.main,
                  borderRadius: borderRadius.md,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xs,
                }
              ]}
            >
              <Ionicons name="download-outline" size={16} color={colors.text.inverse} />
              <Text style={[
                styles.actionButtonText,
                {
                  fontSize: typography.fontSize.sm,
                  fontWeight: typography.fontWeight.medium,
                  color: colors.text.inverse,
                  marginLeft: spacing.xs,
                }
              ]}>
                Save
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* PDF Content */}
        <View style={styles.content}>
          {loading ? (
            <View style={[
              styles.loadingContainer,
              {
                backgroundColor: colors.background.primary,
              }
            ]}>
              <ActivityIndicator size="large" color={colors.primary.main} />
              <Text style={[
                styles.loadingText,
                {
                  fontSize: typography.fontSize.base,
                  color: colors.text.secondary,
                  marginTop: spacing.md,
                }
              ]}>
                Loading {documentType}...
              </Text>
            </View>
          ) : pdfData ? (
            <View style={[
              styles.pdfPreviewContainer,
              {
                backgroundColor: colors.background.card,
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
                margin: spacing.lg,
                borderRadius: borderRadius.lg,
                padding: spacing.xl,
              }
            ]}>
              <Ionicons name="document-text" size={80} color={colors.primary.main} />
              
              <Text style={[
                styles.pdfReadyTitle,
                {
                  fontSize: typography.fontSize.xl,
                  fontWeight: typography.fontWeight.bold,
                  color: colors.text.primary,
                  marginTop: spacing.lg,
                  textAlign: 'center',
                }
              ]}>
                {documentType} Ready
              </Text>
              
              <Text style={[
                styles.pdfReadyDescription,
                {
                  fontSize: typography.fontSize.base,
                  color: colors.text.secondary,
                  marginTop: spacing.md,
                  textAlign: 'center',
                  lineHeight: 24,
                }
              ]}>
                Your {documentType.toLowerCase()} has been generated successfully with your preferred currency and formatting.
              </Text>
              
              <View style={[
                styles.actionButtonsContainer,
                {
                  marginTop: spacing.xl,
                  width: '100%',
                  gap: spacing.md,
                }
              ]}>
                <TouchableOpacity
                  onPress={handleShare}
                  style={[
                    styles.previewActionButton,
                    {
                      backgroundColor: colors.primary.main,
                      borderRadius: borderRadius.md,
                      paddingVertical: spacing.md,
                      paddingHorizontal: spacing.lg,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }
                  ]}
                >
                  <Ionicons name="share-outline" size={20} color={colors.text.inverse} />
                  <Text style={[
                    styles.previewActionButtonText,
                    {
                      fontSize: typography.fontSize.md,
                      fontWeight: typography.fontWeight.semibold,
                      color: colors.text.inverse,
                      marginLeft: spacing.sm,
                    }
                  ]}>
                    Open & Share PDF
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  onPress={handleSave}
                  style={[
                    styles.previewActionButton,
                    {
                      backgroundColor: colors.background.secondary,
                      borderRadius: borderRadius.md,
                      paddingVertical: spacing.md,
                      paddingHorizontal: spacing.lg,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 1,
                      borderColor: colors.border.light,
                    }
                  ]}
                >
                  <Ionicons name="download-outline" size={20} color={colors.text.primary} />
                  <Text style={[
                    styles.previewActionButtonText,
                    {
                      fontSize: typography.fontSize.md,
                      fontWeight: typography.fontWeight.medium,
                      color: colors.text.primary,
                      marginLeft: spacing.sm,
                    }
                  ]}>
                    Save to Device
                  </Text>
                </TouchableOpacity>
              </View>
              
              {fileName && (
                <Text style={[
                  styles.fileNamePreview,
                  {
                    fontSize: typography.fontSize.sm,
                    color: colors.text.disabled,
                    marginTop: spacing.lg,
                    textAlign: 'center',
                  }
                ]}>
                  {fileName}
                </Text>
              )}
            </View>
          ) : (
            <View style={[
              styles.noContentContainer,
              {
                backgroundColor: colors.background.card,
              }
            ]}>
              <Ionicons name="document-outline" size={64} color={colors.text.disabled} />
              <Text style={[
                styles.noContentText,
                {
                  fontSize: typography.fontSize.lg,
                  color: colors.text.secondary,
                  marginTop: spacing.md,
                }
              ]}>
                No PDF to preview
              </Text>
            </View>
          )}
        </View>

        {/* File Info */}
        {fileName && (
          <View style={[
            styles.footer,
            {
              borderTopColor: colors.border.light,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.md,
            }
          ]}>
            <Text style={[
              styles.fileName,
              {
                fontSize: typography.fontSize.sm,
                color: colors.text.secondary,
                textAlign: 'center',
              }
            ]}>
              {fileName}
            </Text>
          </View>
        )}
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButtonText: {},
  content: {
    flex: 1,
  },
  webview: {
    flex: 1,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    textAlign: 'center',
  },
  noContentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    margin: 20,
    borderRadius: 12,
  },
  noContentText: {
    textAlign: 'center',
  },
  footer: {
    borderTopWidth: 1,
  },
  fileName: {},
  pdfPreviewContainer: {
    flex: 1,
  },
  pdfReadyTitle: {},
  pdfReadyDescription: {},
  actionButtonsContainer: {
    flexDirection: 'column',
  },
  previewActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewActionButtonText: {},
  fileNamePreview: {},
});

export default PDFPreviewModal; 