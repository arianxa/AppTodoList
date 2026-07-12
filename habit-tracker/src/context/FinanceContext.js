import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  getTransactions, saveTransactions,
  getBudgets, saveBudgets,
  getDebts, saveDebts,
  getGoals, saveGoals,
} from '../storage/finance';

const FinanceContext = createContext(null);

export function FinanceProvider({ children }) {
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets]           = useState([]);
  const [debts, setDebts]               = useState([]);
  const [goals, setGoals]               = useState([]);
  const [loading, setLoading]           = useState(true);

  useEffect(() => {
    (async () => {
      const [t, b, d, g] = await Promise.all([
        getTransactions(), getBudgets(), getDebts(), getGoals(),
      ]);
      setTransactions(t);
      setBudgets(b);
      setDebts(d);
      setGoals(g);
      setLoading(false);
    })();
  }, []);

  // ── Transacciones ─────────────────────────────────
  const addTransaction = useCallback(async (tx) => {
    const updated = [{ ...tx, id: Date.now().toString(), date: new Date().toISOString() }, ...transactions];
    setTransactions(updated);
    await saveTransactions(updated);
  }, [transactions]);

  const deleteTransaction = useCallback(async (id) => {
    const updated = transactions.filter(t => t.id !== id);
    setTransactions(updated);
    await saveTransactions(updated);
  }, [transactions]);

  // ── Presupuestos ──────────────────────────────────
  const addBudget = useCallback(async (budget) => {
    const updated = [...budgets, { ...budget, id: Date.now().toString() }];
    setBudgets(updated);
    await saveBudgets(updated);
  }, [budgets]);

  const editBudget = useCallback(async (updated) => {
    const list = budgets.map(b => b.id === updated.id ? updated : b);
    setBudgets(list);
    await saveBudgets(list);
  }, [budgets]);

  const deleteBudget = useCallback(async (id) => {
    const updated = budgets.filter(b => b.id !== id);
    setBudgets(updated);
    await saveBudgets(updated);
  }, [budgets]);

  // ── Deudas ────────────────────────────────────────
  const addDebt = useCallback(async (debt) => {
    const updated = [...debts, { ...debt, id: Date.now().toString() }];
    setDebts(updated);
    await saveDebts(updated);
  }, [debts]);

  const editDebt = useCallback(async (updated) => {
    const list = debts.map(d => d.id === updated.id ? updated : d);
    setDebts(list);
    await saveDebts(list);
  }, [debts]);

  const deleteDebt = useCallback(async (id) => {
    const updated = debts.filter(d => d.id !== id);
    setDebts(updated);
    await saveDebts(updated);
  }, [debts]);

  // ── Objetivos ─────────────────────────────────────
  const addGoal = useCallback(async (goal) => {
    const updated = [...goals, { ...goal, id: Date.now().toString() }];
    setGoals(updated);
    await saveGoals(updated);
  }, [goals]);

  const editGoal = useCallback(async (updated) => {
    const list = goals.map(g => g.id === updated.id ? updated : g);
    setGoals(list);
    await saveGoals(list);
  }, [goals]);

  const deleteGoal = useCallback(async (id) => {
    const updated = goals.filter(g => g.id !== id);
    setGoals(updated);
    await saveGoals(updated);
  }, [goals]);

  return (
    <FinanceContext.Provider value={{
      transactions, budgets, debts, goals, loading,
      addTransaction, deleteTransaction,
      addBudget, editBudget, deleteBudget,
      addDebt, editDebt, deleteDebt,
      addGoal, editGoal, deleteGoal,
    }}>
      {children}
    </FinanceContext.Provider>
  );
}

export const useFinanceContext = () => useContext(FinanceContext);