import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightTheme, darkTheme } from '../theme/themes';
import { setThemeColors } from '../theme/colors';

const SettingsContext = createContext(null);

const SETTINGS_KEY = '@sentir:settings';

const DEFAULT_SETTINGS = {
  userName: 'Rowan',
  userEmail: '',
  theme: 'light',       // 'light' | 'dark'
  language: 'es',       // 'es' | 'en'
  currency: 'EUR',      // 'EUR' | 'USD' | 'GBP'
  notifications: true,
  hasCompletedOnboarding: false,
};

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(SETTINGS_KEY);
      let loaded = DEFAULT_SETTINGS;
      if (raw) loaded = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      setSettings(loaded);
      setThemeColors(loaded.theme);
      setLoading(false);
    })();
  }, []);

  const updateSetting = async (key, value) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    setThemeColors(updated.theme);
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

  const completeOnboarding = async (name, email) => {
    const nextSettings = {
      ...settings,
      userName: name || settings.userName || 'Amiga',
      userEmail: email || '',
      hasCompletedOnboarding: true,
    };
    setSettings(nextSettings);
    setThemeColors(nextSettings.theme);
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(nextSettings));
  };

  const colors = settings.theme === 'dark' ? darkTheme : lightTheme;

  const currencySymbol = { EUR: '€', USD: '$', GBP: '£' }[settings.currency] ?? '€';

  return (
    <SettingsContext.Provider value={{
      settings, loading, colors,
      currencySymbol, updateSetting, clearAllData, completeOnboarding,
    }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);