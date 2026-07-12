import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightTheme, darkTheme } from '../theme/themes';

const SettingsContext = createContext(null);

const SETTINGS_KEY = '@sentir:settings';

const DEFAULT_SETTINGS = {
  userName: 'Rowan',
  theme: 'light',       // 'light' | 'dark'
  language: 'es',       // 'es' | 'en'
  currency: 'EUR',      // 'EUR' | 'USD' | 'GBP'
  notifications: true,
};

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(SETTINGS_KEY);
      if (raw) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(raw) });
      setLoading(false);
    })();
  }, []);

  const updateSetting = async (key, value) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
  };

  const clearAllData = async () => {
    const keys = [
      '@habittracker:habits',
      '@habittracker:logs',
      '@habittracker:tasks',
      '@habittracker:books',
      '@sentir:transactions',
      '@sentir:budgets',
      '@sentir:debts',
      '@sentir:goals',
    ];
    await AsyncStorage.multiRemove(keys);
  };

  const colors = settings.theme === 'dark' ? darkTheme : lightTheme;

  const currencySymbol = { EUR: '€', USD: '$', GBP: '£' }[settings.currency] ?? '€';

  return (
    <SettingsContext.Provider value={{
      settings, loading, colors,
      currencySymbol, updateSetting, clearAllData,
    }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);