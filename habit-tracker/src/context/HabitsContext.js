import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getHabits, saveHabits, getLogs, saveLogs } from '../storage/habits';

const HabitsContext = createContext(null);

const todayKey = () => new Date().toISOString().split('T')[0];

export function HabitsProvider({ children }) {
  const [habits, setHabits] = useState([]);
  const [logs, setLogs] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [h, l] = await Promise.all([getHabits(), getLogs()]);
      setHabits(h);
      setLogs(l);
      setLoading(false);
    })();
  }, []);

  const logHabit = useCallback(async (habitId, value) => {
    const today = todayKey();
    const updated = {
      ...logs,
      [today]: { ...logs[today], [habitId]: value },
    };
    setLogs(updated);
    await saveLogs(updated);
  }, [logs]);
  const logHabitForDate = useCallback(async (habitId, value, dateKey) => {
  const updated = {
    ...logs,
    [dateKey]: { ...logs[dateKey], [habitId]: value },
  };
  setLogs(updated);
  await saveLogs(updated);
}, [logs]);

  const getTodayValue = useCallback((habitId) => {
    return logs[todayKey()]?.[habitId] ?? null;
  }, [logs]);

  const addHabit = useCallback(async (habit) => {
    const updated = [...habits, { ...habit, id: Date.now().toString() }];
    setHabits(updated);
    await saveHabits(updated);
  }, [habits]);

  const editHabit = useCallback(async (updatedHabit) => {
    const updated = habits.map(h => h.id === updatedHabit.id ? updatedHabit : h);
    setHabits(updated);
    await saveHabits(updated);
  }, [habits]);

  const deleteHabit = useCallback(async (habitId) => {
    const updated = habits.filter(h => h.id !== habitId);
    setHabits(updated);
    await saveHabits(updated);
  }, [habits]);

  return (
    <HabitsContext.Provider value={{
      habits, logs, loading,
      logHabit, getTodayValue,logHabitForDate,
      addHabit, editHabit, deleteHabit,
    }}>
      {children}
    </HabitsContext.Provider>
  );
}

export const useHabitsContext = () => useContext(HabitsContext);