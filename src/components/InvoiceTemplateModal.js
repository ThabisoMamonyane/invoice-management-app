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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import Button from './Button';

const InvoiceTemplateModal = ({ 
  visible, 
  onClose, 
  onTemplateSaved,
  currentTemplate = null
}) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  const [loading, setLoading] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState('modern');
  const [selectedColorScheme, setSelectedColorScheme] = useState('green');
  const [selectedFont, setSelectedFont] = useState('system');

  const templates = [
    {
      id: 'modern',
      name: 'Modern',
      description: 'Clean and professional design',
      preview: 'Modern layout with card-based sections',
    },
    {
      id: 'classic',
      name: 'Classic',
      description: 'Traditional business invoice',
      preview: 'Traditional table-based layout',
    },
    {
      id: 'minimal',
      name: 'Minimal',
      description: 'Simple and clean',
      preview: 'Minimal design with lots of white space',
    },
  ];

  const colorSchemes = [
    { id: 'green', name: 'Green', primary: '#4CAF50', secondary: '#E8F5E8' },
    { id: 'blue', name: 'Blue', primary: '#2196F3', secondary: '#E3F2FD' },
    { id: 'purple', name: 'Purple', primary: '#9C27B0', secondary: '#F3E5F5' },
    { id: 'orange', name: 'Orange', primary: '#FF9800', secondary: '#FFF3E0' },
    { id: 'red', name: 'Red', primary: '#F44336', secondary: '#FFEBEE' },
    { id: 'gray', name: 'Gray', primary: '#607D8B', secondary: '#F5F5F5' },
  ];

  const fonts = [
    { id: 'system', name: 'System Default', family: 'System' },
    { id: 'roboto', name: 'Roboto', family: 'Roboto' },
    { id: 'opensans', name: 'Open Sans', family: 'OpenSans' },
    { id: 'lato', name: 'Lato', family: 'Lato' },
  ];

  useEffect(() => {
    if (visible && currentTemplate) {
      setSelectedTemplate(currentTemplate.template || 'modern');
      setSelectedColorScheme(currentTemplate.colorScheme || 'green');
      setSelectedFont(currentTemplate.font || 'system');
    }
  }, [visible, currentTemplate]);

  const handleSave = async () => {
    try {
      setLoading(true);

      const templateData = {
        template: selectedTemplate,
        colorScheme: selectedColorScheme,
        font: selectedFont,
      };

      // Here you would save to your backend/storage
      // For now, we'll just simulate saving
      await new Promise(resolve => setTimeout(resolve, 1000));

      Alert.alert(
        'Success',
        'Invoice template updated successfully!',
        [{ text: 'OK', onPress: () => {
          onTemplateSaved(templateData);
          onClose();
        }}]
      );
    } catch (error) {
      console.error('Error saving template:', error);
      Alert.alert('Error', 'Failed to update template');
    } finally {
      setLoading(false);
    }
  };

  const renderTemplateOption = (template) => (
    <TouchableOpacity
      key={template.id}
      style={[
        styles.optionCard,
        {
          backgroundColor: colors.background.card,
          borderRadius: borderRadius.lg,
          padding: spacing.lg,
          marginBottom: spacing.md,
          borderWidth: 2,
          borderColor: selectedTemplate === template.id 
            ? colors.primary.main 
            : colors.border.light,
          ...shadows.sm,
        }
      ]}
      onPress={() => setSelectedTemplate(template.id)}
    >
      <View style={styles.optionHeader}>
        <Text style={[
          styles.optionTitle,
          {
            fontSize: typography.fontSize.lg,
            fontWeight: typography.fontWeight.semibold,
            color: colors.text.primary,
          }
        ]}>
          {template.name}
        </Text>
        {selectedTemplate === template.id && (
          <Ionicons name="checkmark-circle" size={24} color={colors.primary.main} />
        )}
      </View>
      <Text style={[
        styles.optionDescription,
        {
          fontSize: typography.fontSize.sm,
          color: colors.text.secondary,
          marginTop: spacing.xs,
        }
      ]}>
        {template.description}
      </Text>
      <Text style={[
        styles.optionPreview,
        {
          fontSize: typography.fontSize.xs,
          color: colors.text.disabled,
          marginTop: spacing.xs,
          fontStyle: 'italic',
        }
      ]}>
        {template.preview}
      </Text>
    </TouchableOpacity>
  );

  const renderColorOption = (colorScheme) => (
    <TouchableOpacity
      key={colorScheme.id}
      style={[
        styles.colorOption,
        {
          backgroundColor: colors.background.card,
          borderRadius: borderRadius.lg,
          padding: spacing.md,
          marginRight: spacing.md,
          marginBottom: spacing.md,
          borderWidth: 2,
          borderColor: selectedColorScheme === colorScheme.id 
            ? colors.primary.main 
            : colors.border.light,
          alignItems: 'center',
          minWidth: 80,
        }
      ]}
      onPress={() => setSelectedColorScheme(colorScheme.id)}
    >
      <View style={[
        styles.colorPreview,
        {
          backgroundColor: colorScheme.primary,
          width: 40,
          height: 40,
          borderRadius: 20,
          marginBottom: spacing.xs,
        }
      ]} />
      <Text style={[
        styles.colorName,
        {
          fontSize: typography.fontSize.sm,
          fontWeight: typography.fontWeight.medium,
          color: colors.text.primary,
        }
      ]}>
        {colorScheme.name}
      </Text>
      {selectedColorScheme === colorScheme.id && (
        <Ionicons 
          name="checkmark-circle" 
          size={16} 
          color={colors.primary.main}
          style={{ marginTop: spacing.xs }}
        />
      )}
    </TouchableOpacity>
  );

  const renderFontOption = (font) => (
    <TouchableOpacity
      key={font.id}
      style={[
        styles.fontOption,
        {
          backgroundColor: colors.background.card,
          borderRadius: borderRadius.lg,
          padding: spacing.lg,
          marginBottom: spacing.md,
          borderWidth: 2,
          borderColor: selectedFont === font.id 
            ? colors.primary.main 
            : colors.border.light,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }
      ]}
      onPress={() => setSelectedFont(font.id)}
    >
      <View>
        <Text style={[
          styles.fontName,
          {
            fontSize: typography.fontSize.base,
            fontWeight: typography.fontWeight.semibold,
            color: colors.text.primary,
            fontFamily: font.family,
          }
        ]}>
          {font.name}
        </Text>
        <Text style={[
          styles.fontPreview,
          {
            fontSize: typography.fontSize.sm,
            color: colors.text.secondary,
            marginTop: spacing.xs,
            fontFamily: font.family,
          }
        ]}>
          Sample invoice text
        </Text>
      </View>
      {selectedFont === font.id && (
        <Ionicons name="checkmark-circle" size={24} color={colors.primary.main} />
      )}
    </TouchableOpacity>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView
        style={[
          styles.container,
          { backgroundColor: colors.background.primary },
        ]}
      >
        {/* Header */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: colors.background.primary,
              borderBottomColor: colors.border.light,
            },
          ]}
        >
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
          >
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <Text
            style={[
              styles.title,
              {
                fontSize: typography.fontSize.xl,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text.primary,
              },
            ]}
          >
            Invoice Template
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={[styles.form, { paddingHorizontal: spacing.lg, paddingTop: spacing.lg }]}>
            
            {/* Template Selection */}
            <Text style={[
              styles.sectionTitle,
              {
                fontSize: typography.fontSize.lg,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text.primary,
                marginBottom: spacing.md,
              }
            ]}>
              Template Layout
            </Text>
            
            {templates.map(renderTemplateOption)}

            {/* Color Scheme */}
            <Text style={[
              styles.sectionTitle,
              {
                fontSize: typography.fontSize.lg,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text.primary,
                marginTop: spacing.xl,
                marginBottom: spacing.md,
              }
            ]}>
              Color Scheme
            </Text>
            
            <View style={styles.colorGrid}>
              {colorSchemes.map(renderColorOption)}
            </View>

            {/* Font Selection */}
            <Text style={[
              styles.sectionTitle,
              {
                fontSize: typography.fontSize.lg,
                fontWeight: typography.fontWeight.semibold,
                color: colors.text.primary,
                marginTop: spacing.xl,
                marginBottom: spacing.md,
              }
            ]}>
              Font Family
            </Text>
            
            {fonts.map(renderFontOption)}

            {/* Preview Note */}
            <View style={[
              styles.previewNote,
              {
                backgroundColor: colors.background.secondary,
                borderRadius: borderRadius.lg,
                padding: spacing.lg,
                marginTop: spacing.xl,
              }
            ]}>
              <Ionicons name="information-circle" size={20} color={colors.primary.main} />
              <Text style={[
                styles.previewText,
                {
                  fontSize: typography.fontSize.sm,
                  color: colors.text.secondary,
                  marginLeft: spacing.sm,
                  flex: 1,
                }
              ]}>
                Changes will be applied to all future invoices and quotations. Existing documents remain unchanged.
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* Footer */}
        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.background.primary,
              borderTopColor: colors.border.light,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.lg,
            },
          ]}
        >
          <Button
            title="Apply Template"
            onPress={handleSave}
            loading={loading}
            style={{ flex: 1 }}
          />
        </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
  },
  form: {
    paddingBottom: 40,
  },
  sectionTitle: {
    marginBottom: 16,
  },
  optionCard: {
    marginBottom: 12,
  },
  optionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionTitle: {},
  optionDescription: {},
  optionPreview: {},
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  colorOption: {
    alignItems: 'center',
  },
  colorPreview: {},
  colorName: {},
  fontOption: {},
  fontName: {},
  fontPreview: {},
  previewNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  previewText: {},
  footer: {
    borderTopWidth: 1,
  },
});

export default InvoiceTemplateModal; 