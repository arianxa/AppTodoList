import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getBooks, saveBooks } from '../storage/books';

const BooksContext = createContext(null);

export function BooksProvider({ children }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const b = await getBooks();
      setBooks(b);
      setLoading(false);
    })();
  }, []);

  const addBook = useCallback(async (book) => {
    const updated = [...books, {
      ...book,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      pagesRead: book.pagesRead ?? 0,
      rating: book.rating ?? 0,
      review: book.review ?? '',
      status: book.status ?? 'leyendo',
    }];
    setBooks(updated);
    await saveBooks(updated);
  }, [books]);

  const editBook = useCallback(async (updatedBook) => {
    const updated = books.map(b => b.id === updatedBook.id ? updatedBook : b);
    setBooks(updated);
    await saveBooks(updated);
  }, [books]);

  const deleteBook = useCallback(async (bookId) => {
    const updated = books.filter(b => b.id !== bookId);
    setBooks(updated);
    await saveBooks(updated);
  }, [books]);

  return (
    <BooksContext.Provider value={{ books, loading, addBook, editBook, deleteBook }}>
      {children}
    </BooksContext.Provider>
  );
}

export const useBooksContext = () => useContext(BooksContext);