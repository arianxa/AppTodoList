import AsyncStorage from '@react-native-async-storage/async-storage';
import { defaultHabits } from '../data/defaultHabits';

const HABITS_KEY = '@habittracker:habits';
const LOGS_KEY = '@habittracker:logs';

// ── Hábitos ──────────────────────────────────────────

export const getHabits = async () => {
  const raw = await AsyncStorage.getItem(HABITS_KEY);
  if (raw === null) {
    // Primera vez: sembrar defaultHabits
    await AsyncStorage.setItem(HABITS_KEY, JSON.stringify(defaultHabits));
    return defaultHabits;
  }
  return JSON.parse(raw);
};

export const saveHabits = async (habits) =>
  AsyncStorage.setItem(HABITS_KEY, JSON.stringify(habits));

// ── Logs (registro diario) ────────────────────────────
// Estructura: { '2025-06-18': { '1': 3, '2': true, '10': 4 } }

export const getLogs = async () => {
  const raw = await AsyncStorage.getItem(LOGS_KEY);
  return raw ? JSON.parse(raw) : {};
};

export const saveLogs = async (logs) =>
  AsyncStorage.setItem(LOGS_KEY, JSON.stringify(logs));