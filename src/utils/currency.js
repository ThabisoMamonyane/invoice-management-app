// Currency utilities and data

export const CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$', flag: '🇺🇸' },
  { code: 'EUR', name: 'Euro', symbol: '€', flag: '🇪🇺' },
  { code: 'GBP', name: 'British Pound', symbol: '£', flag: '🇬🇧' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', flag: '🇯🇵' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', flag: '🇨🇦' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', flag: '🇦🇺' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF', flag: '🇨🇭' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', flag: '🇨🇳' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', flag: '🇮🇳' },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$', flag: '🇧🇷' },
  { code: 'MXN', name: 'Mexican Peso', symbol: '$', flag: '🇲🇽' },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩', flag: '🇰🇷' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', flag: '🇸🇬' },
  { code: 'NOK', name: 'Norwegian Krone', symbol: 'kr', flag: '🇳🇴' },
  { code: 'SEK', name: 'Swedish Krona', symbol: 'kr', flag: '🇸🇪' },
  { code: 'DKK', name: 'Danish Krone', symbol: 'kr', flag: '🇩🇰' },
  { code: 'PLN', name: 'Polish Zloty', symbol: 'zł', flag: '🇵🇱' },
  { code: 'TRY', name: 'Turkish Lira', symbol: '₺', flag: '🇹🇷' },
  { code: 'RUB', name: 'Russian Ruble', symbol: '₽', flag: '🇷🇺' },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R', flag: '🇿🇦' },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$', flag: '🇭🇰' },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$', flag: '🇳🇿' },
  { code: 'ILS', name: 'Israeli Shekel', symbol: '₪', flag: '🇮🇱' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ', flag: '🇦🇪' },
  { code: 'SAR', name: 'Saudi Riyal', symbol: 'ر.س', flag: '🇸🇦' },
];

export const getCurrencyByCode = (code) => {
  return CURRENCIES.find(currency => currency.code === code) || CURRENCIES[0];
};

export const formatCurrency = (amount, currencyCode = 'USD', options = {}) => {
  const currency = getCurrencyByCode(currencyCode);
  const numericAmount = parseFloat(amount) || 0;
  
  const defaultOptions = {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    showSymbol: true,
    showCode: false,
    ...options
  };

  // Format the number
  let formattedAmount = numericAmount.toLocaleString('en-US', {
    minimumFractionDigits: defaultOptions.minimumFractionDigits,
    maximumFractionDigits: defaultOptions.maximumFractionDigits,
  });

  // Add currency symbol and/or code
  if (defaultOptions.showSymbol && defaultOptions.showCode) {
    return `${currency.symbol}${formattedAmount} ${currency.code}`;
  } else if (defaultOptions.showSymbol) {
    return `${currency.symbol}${formattedAmount}`;
  } else if (defaultOptions.showCode) {
    return `${formattedAmount} ${currency.code}`;
  } else {
    return formattedAmount;
  }
};

export const formatCurrencyCompact = (amount, currencyCode = 'USD') => {
  const numericAmount = parseFloat(amount) || 0;
  const currency = getCurrencyByCode(currencyCode);
  
  if (numericAmount >= 1000000) {
    return `${currency.symbol}${(numericAmount / 1000000).toFixed(1)}M`;
  } else if (numericAmount >= 1000) {
    return `${currency.symbol}${(numericAmount / 1000).toFixed(1)}K`;
  } else {
    return `${currency.symbol}${numericAmount.toFixed(0)}`;
  }
};

export default {
  CURRENCIES,
  getCurrencyByCode,
  formatCurrency,
  formatCurrencyCompact,
}; 