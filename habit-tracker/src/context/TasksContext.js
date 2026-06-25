import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getTasks, saveTasks } from '../storage/tasks';

const TasksContext = createContext(null);

export function TasksProvider({ children }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const t = await getTasks();
      setTasks(t);
      setLoading(false);
    })();
  }, []);

  const addTask = useCallback(async (task) => {
    const updatedTask = {
      ...task,
      id: task.id || Date.now().toString(),
      completed: false,
      createdAt: new Date().toISOString()
    };
    const updated = [...tasks, updatedTask];
    setTasks(updated);
    await saveTasks(updated);
  }, [tasks]);

  const toggleTask = useCallback(async (taskId) => {
    const updated = tasks.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t);
    setTasks(updated);
    await saveTasks(updated);
  }, [tasks]);

  const editTask = useCallback(async (updatedTask) => {
    const updated = tasks.map(t => t.id === updatedTask.id ? updatedTask : t);
    setTasks(updated);
    await saveTasks(updated);
  }, [tasks]);

  const deleteTask = useCallback(async (taskId) => {
    const updated = tasks.filter(t => t.id !== taskId);
    setTasks(updated);
    await saveTasks(updated);
  }, [tasks]);

  return (
    <TasksContext.Provider value={{ tasks, loading, addTask, toggleTask, editTask, deleteTask }}>
      {children}
    </TasksContext.Provider>
  );
}

export const useTasksContext = () => useContext(TasksContext);