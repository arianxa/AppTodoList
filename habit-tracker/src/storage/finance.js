import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  transactions: '@sentir:transactions',
  budgets:      '@sentir:budgets',
  debts:        '@sentir:debts',
  goals:        '@sentir:goals',
};

export const getTransactions = async () => {
  const raw = await AsyncStorage.getItem(KEYS.transactions);
  return raw ? JSON.parse(raw) : [];
};
export const saveTransactions = async (data) =>
  AsyncStorage.setItem(KEYS.transactions, JSON.stringify(data));

export const getBudgets = async () => {
  const raw = await AsyncStorage.getItem(KEYS.budgets);
  return raw ? JSON.parse(raw) : [];
};
export const saveBudgets = async (data) =>
  AsyncStorage.setItem(KEYS.budgets, JSON.stringify(data));

export const getDebts = async () => {
  const raw = await AsyncStorage.getItem(KEYS.debts);
  return raw ? JSON.parse(raw) : [];
};
export const saveDebts = async (data) =>
  AsyncStorage.setItem(KEYS.debts, JSON.stringify(data));

export const getGoals = async () => {
  const raw = await AsyncStorage.getItem(KEYS.goals);
  return raw ? JSON.parse(raw) : [];
};
export const saveGoals = async (data) =>
  AsyncStorage.setItem(KEYS.goals, JSON.stringify(data));