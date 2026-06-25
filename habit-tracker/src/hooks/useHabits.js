import { useState, useEffect, useCallback } from 'react';
import { getHabits, saveHabits, getLogs, saveLogs } from '../storage/habits';

const todayKey = () => new Date().toISOString().split('T')[0];

export const useHabits = () => {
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

  // Marcar/actualizar un hábito hoy
  const logHabit = useCallback(async (habitId, value) => {
    const today = todayKey();
    const updated = {
      ...logs,
      [today]: { ...logs[today], [habitId]: value },
    };
    setLogs(updated);
    await saveLogs(updated);
  }, [logs]);

  // Leer el valor de hoy para un hábito
  const getTodayValue = useCallback((habitId) => {
    return logs[todayKey()]?.[habitId] ?? null;
  }, [logs]);

  // Añadir hábito nuevo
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
  // Borrar hábito
  const deleteHabit = useCallback(async (habitId) => {
    const updated = habits.filter(h => h.id !== habitId);
    setHabits(updated);
    await saveHabits(updated);
  }, [habits]);

return { habits, logs, loading, logHabit, getTodayValue, addHabit, editHabit, deleteHabit };
};