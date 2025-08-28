import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { profileService } from '../services/dataServices';
import { formatCurrency, formatCurrencyCompact, getCurrencyByCode } from '../utils/currency';

const CurrencyContext = createContext();

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};

export const CurrencyProvider = ({ children }) => {
  const { user } = useAuth();
  const [currency, setCurrency] = useState('USD');
  const [loading, setLoading] = useState(false);

  // Load user's currency preference when they login
  useEffect(() => {
    if (user) {
      loadUserCurrency();
    }
  }, [user]);

  const loadUserCurrency = async () => {
    try {
      setLoading(true);
      const { data, error } = await profileService.get();
      
      if (!error && data?.currency) {
        setCurrency(data.currency);
      }
    } catch (error) {
      console.error('Error loading user currency:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateCurrency = async (newCurrency) => {
    try {
      setLoading(true);
      
      console.log('Updating currency to:', newCurrency);
      
      // Update in database
      const { data, error } = await profileService.update({ currency: newCurrency });
      
      console.log('Profile update result:', { data, error });
      
      if (!error) {
        setCurrency(newCurrency);
        console.log('Currency updated successfully to:', newCurrency);
        return { error: null };
      }
      
      console.error('Profile update error:', error);
      return { error };
    } catch (error) {
      console.error('Error updating currency - caught exception:', error);
      return { error };
    } finally {
      setLoading(false);
    }
  };

  const formatAmount = (amount, options = {}) => {
    return formatCurrency(amount, currency, options);
  };

  const formatAmountCompact = (amount) => {
    return formatCurrencyCompact(amount, currency);
  };

  const getCurrentCurrency = () => {
    return getCurrencyByCode(currency);
  };

  const value = {
    currency,
    loading,
    updateCurrency,
    formatAmount,
    formatAmountCompact,
    getCurrentCurrency,
  };

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}; 