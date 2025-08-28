import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, FlatList, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { CURRENCIES } from '../utils/currency';

const CurrencyPicker = ({
  label,
  value,
  onSelect,
  placeholder = "Select a currency",
  error,
  style
}) => {
  const { colors, typography, spacing, borderRadius, shadows } = useTheme();
  const [isVisible, setIsVisible] = useState(false);
  const [searchText, setSearchText] = useState('');
  const searchInputRef = useRef(null);

  const filteredCurrencies = CURRENCIES.filter(currency =>
    currency.name.toLowerCase().includes(searchText.toLowerCase()) ||
    currency.code.toLowerCase().includes(searchText.toLowerCase())
  );

  const selectedCurrency = CURRENCIES.find(currency => currency.code === value);

  const handleSelect = (currency) => {
    onSelect(currency.code);
    setIsVisible(false);
    setSearchText('');
  };

  const openPicker = () => {
    setIsVisible(true);
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 100);
  };

  const renderCurrencyItem = ({ item }) => (
    <TouchableOpacity
      style={[
        styles.currencyItem,
        {
          backgroundColor: colors.background.card,
          borderBottomColor: colors.border.light,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.lg,
        }
      ]}
      onPress={() => handleSelect(item)}
    >
      <View style={styles.currencyContent}>
        <Text style={[styles.flag, { fontSize: 24, marginRight: spacing.md }]}>
          {item.flag}
        </Text>
        <View style={styles.currencyInfo}>
          <View style={styles.currencyHeader}>
            <Text style={[
              styles.currencyName,
              {
                fontSize: typography.fontSize.base,
                fontWeight: typography.fontWeight.medium,
                color: colors.text.primary,
              }
            ]}>
              {item.name}
            </Text>
            <Text style={[
              styles.currencySymbol,
              {
                fontSize: typography.fontSize.base,
                fontWeight: typography.fontWeight.bold,
                color: colors.primary.main,
                marginLeft: spacing.sm,
              }
            ]}>
              {item.symbol}
            </Text>
          </View>
          <Text style={[
            styles.currencyCode,
            {
              fontSize: typography.fontSize.sm,
              color: colors.text.secondary,
              marginTop: 2,
            }
          ]}>
            {item.code}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, style]}>
      {label && (
        <Text style={[
          styles.label,
          {
            fontSize: typography.fontSize.sm,
            fontWeight: typography.fontWeight.medium,
            color: colors.text.primary,
            marginBottom: spacing.xs,
          }
        ]}>
          {label}
        </Text>
      )}

      <TouchableOpacity
        style={[
          styles.picker,
          {
            backgroundColor: colors.background.surface,
            borderColor: error ? colors.status.error : colors.border.light,
            borderRadius: borderRadius.lg,
            borderWidth: 1,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.md,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }
        ]}
        onPress={openPicker}
      >
        <View style={styles.selectedContainer}>
          {selectedCurrency ? (
            <>
              <Text style={[styles.selectedFlag, { fontSize: 20, marginRight: spacing.sm }]}>
                {selectedCurrency.flag}
              </Text>
              <Text style={[
                styles.selectedText,
                {
                  fontSize: typography.fontSize.base,
                  color: colors.text.primary,
                }
              ]}>
                {selectedCurrency.code} - {selectedCurrency.name}
              </Text>
              <Text style={[
                styles.selectedSymbol,
                {
                  fontSize: typography.fontSize.base,
                  fontWeight: typography.fontWeight.bold,
                  color: colors.primary.main,
                  marginLeft: spacing.sm,
                }
              ]}>
                {selectedCurrency.symbol}
              </Text>
            </>
          ) : (
            <Text style={[
              styles.placeholderText,
              {
                fontSize: typography.fontSize.base,
                color: colors.text.disabled,
              }
            ]}>
              {placeholder}
            </Text>
          )}
        </View>

        <Ionicons
          name="chevron-down"
          size={20}
          color={colors.text.secondary}
        />
      </TouchableOpacity>

      {error && (
        <Text style={[
          styles.errorText,
          {
            fontSize: typography.fontSize.sm,
            color: colors.status.error,
            marginTop: spacing.xs,
          }
        ]}>
          {error}
        </Text>
      )}

      <Modal
        visible={isVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsVisible(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.background.primary }]}>
          {/* Modal Header */}
          <View style={[
            styles.modalHeader,
            {
              borderBottomColor: colors.border.light,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.md,
            }
          ]}>
            <Text style={[
              styles.modalTitle,
              {
                fontSize: typography.textStyles.header.fontSize,
                fontWeight: typography.textStyles.header.fontWeight,
                color: colors.text.primary,
              }
            ]}>
              Select Currency
            </Text>
            <TouchableOpacity onPress={() => setIsVisible(false)}>
              <Ionicons name="close" size={24} color={colors.text.secondary} />
            </TouchableOpacity>
          </View>

          {/* Search Input */}
          <View style={[styles.searchContainer, { paddingHorizontal: spacing.lg, paddingVertical: spacing.md }]}>
            <View style={[
              styles.searchInputContainer,
              {
                backgroundColor: colors.background.surface,
                borderColor: colors.border.light,
                borderRadius: borderRadius.lg,
                borderWidth: 1,
                paddingHorizontal: spacing.md,
                flexDirection: 'row',
                alignItems: 'center',
              }
            ]}>
              <Ionicons name="search" size={20} color={colors.text.secondary} style={{ marginRight: spacing.sm }} />
              <TextInput
                ref={searchInputRef}
                style={[
                  styles.searchInput,
                  {
                    flex: 1,
                    fontSize: typography.fontSize.base,
                    color: colors.text.primary,
                    paddingVertical: spacing.md,
                  }
                ]}
                placeholder="Search currencies..."
                placeholderTextColor={colors.text.disabled}
                value={searchText}
                onChangeText={setSearchText}
                autoCorrect={false}
                autoCapitalize="none"
              />
              {searchText.length > 0 && (
                <TouchableOpacity onPress={() => setSearchText('')}>
                  <Ionicons name="close-circle" size={20} color={colors.text.secondary} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Currencies List */}
          <FlatList
            data={filteredCurrencies}
            keyExtractor={(item) => item.code}
            renderItem={renderCurrencyItem}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={{ flex: 1 }}
          />
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {},
  picker: {},
  selectedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  selectedFlag: {},
  selectedText: {
    flex: 1,
  },
  selectedSymbol: {},
  placeholderText: {},
  errorText: {
    fontSize: 12,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  modalTitle: {},
  searchContainer: {},
  searchInputContainer: {},
  searchInput: {},
  currencyItem: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  currencyContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flag: {},
  currencyInfo: {
    flex: 1,
  },
  currencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencyName: {
    flex: 1,
  },
  currencySymbol: {},
  currencyCode: {},
});

export default CurrencyPicker; 