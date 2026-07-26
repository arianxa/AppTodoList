import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  transactions: '@sentir:transactions',
  budgets:      '@sentir:budgets',
  debts:        '@sentir:debts',
  goals:        '@sentir:goals',
    customCategories: '@sentir:customCategories',
      hiddenCategories: '@sentir:hiddenCategories',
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
export const getCustomCategories = async () => {
  const raw = await AsyncStorage.getItem(KEYS.customCategories);
  return raw ? JSON.parse(raw) : [];
};
export const saveCustomCategories = async (data) =>
  AsyncStorage.setItem(KEYS.customCategories, JSON.stringify(data));
export const getHiddenCategories = async () => {
  const raw = await AsyncStorage.getItem(KEYS.hiddenCategories);
  return raw ? JSON.parse(raw) : [];
};
export const saveHiddenCategories = async (data) =>
  AsyncStorage.setItem(KEYS.hiddenCategories, JSON.stringify(data));