import { useCurrency } from '../context/CurrencyContext';

export const useCurrencyFormat = () => {
  const { formatAmount, formatAmountCompact, getCurrentCurrency } = useCurrency();

  return {
    formatAmount,
    formatAmountCompact,
    getCurrentCurrency,
  };
}; 