import AsyncStorage from '@react-native-async-storage/async-storage';

const TASKS_KEY = '@habittracker:tasks';

export const getTasks = async () => {
  const raw = await AsyncStorage.getItem(TASKS_KEY);
  return raw ? JSON.parse(raw) : [];
};

export const saveTasks = async (tasks) =>
  AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tasks));