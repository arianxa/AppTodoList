import AsyncStorage from '@react-native-async-storage/async-storage';

const BOOKS_KEY = '@habittracker:books';

export const getBooks = async () => {
  const raw = await AsyncStorage.getItem(BOOKS_KEY);
  return raw ? JSON.parse(raw) : [];
};

export const saveBooks = async (books) =>
  AsyncStorage.setItem(BOOKS_KEY, JSON.stringify(books));