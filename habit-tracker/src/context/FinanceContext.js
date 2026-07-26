import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  getTransactions, saveTransactions,
  getBudgets, saveBudgets,
  getDebts, saveDebts,
  getGoals, saveGoals,
  getCustomCategories, saveCustomCategories,
 getHiddenCategories, saveHiddenCategories,

} from '../storage/finance';
import { currentMonth, txMonth, monthsBetween } from '../components/finance/financeUtils';

const FinanceContext = createContext(null);

export function FinanceProvider({ children }) {
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets]           = useState([]);
  const [debts, setDebts]               = useState([]);
  const [goals, setGoals]               = useState([]);
  const [customCategories, setCustomCategories] = useState([]);
  const [hiddenCategories, setHiddenCategories] = useState([]);
  const [loading, setLoading]           = useState(true);

  useEffect(() => {
    (async () => {
         const [t, b, d, g, c, h] = await Promise.all([
      getTransactions(), getBudgets(), getDebts(), getGoals(), getCustomCategories(), getHiddenCategories(),
    ]);
      setBudgets(b);
      setDebts(d);
      setGoals(g);
      setCustomCategories(c);
      setHiddenCategories(h);
      const withRecurring = await ensureRecurringTransactions(t);
      setTransactions(withRecurring);
      setLoading(false);
    })();
  }, []);

  // ── Genera copias de gastos/ingresos recurrentes para los meses que falten ──
  const ensureRecurringTransactions = async (txList) => {
    const nowMonth = currentMonth();
    const groups = {};
    txList.filter(t => t.recurring).forEach(t => {
      const key = t.recurringId || t.id;
      if (!groups[key]) groups[key] = [];
      groups[key].push(t);
    });

    const toAdd = [];
    Object.values(groups).forEach(group => {
      group.sort((a, b) => new Date(a.date) - new Date(b.date));
      const last = group[group.length - 1];
      const lastMonth = txMonth(last.date);
      monthsBetween(lastMonth, nowMonth).forEach(m => {
        toAdd.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          type: last.type,
          amount: last.amount,
          concept: last.concept,
          category: last.category,
          recurring: true,
          recurringId: last.recurringId || last.id,
          date: `${m}-01T00:00:00.000Z`,
        });
      });
    });

    if (toAdd.length === 0) return txList;
    const updated = [...toAdd, ...txList];
    await saveTransactions(updated);
    return updated;
  };

  // ── Transacciones ─────────────────────────────────
  const addTransaction = useCallback(async (tx) => {
    const id = Date.now().toString();
    const newTx = {
      ...tx,
      id,
      date: new Date().toISOString(),
      recurringId: tx.recurring ? id : undefined,
    };
    const updated = [newTx, ...transactions];
    setTransactions(updated);
    await saveTransactions(updated);
  }, [transactions]);

  const editTransaction = useCallback(async (updated) => {
    const list = transactions.map(t => t.id === updated.id ? { ...t, ...updated } : t);
    setTransactions(list);
    await saveTransactions(list);
  }, [transactions]);

  const deleteTransaction = useCallback(async (id) => {
    const updated = transactions.filter(t => t.id !== id);
    setTransactions(updated);
    await saveTransactions(updated);
  }, [transactions]);

  const moveTransactionsCategory = useCallback(async (fromCategory, toCategory) => {
    const updated = transactions.map(tx => tx.category === fromCategory ? { ...tx, category: toCategory } : tx);
    setTransactions(updated);
    await saveTransactions(updated);
  }, [transactions]);

  // ── Presupuestos ──────────────────────────────────
const addBudget = useCallback(async (budget) => {
  const exists = budgets.some(b => b.category === budget.category);
  if (exists) {
    console.warn('Ya existe un presupuesto para esta categoría');
    return false;
  }
  const updated = [...budgets, { ...budget, id: Date.now().toString() }];
  setBudgets(updated);
  await saveBudgets(updated);
  return true;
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

  // ── Categorías personalizadas ─────────────────────
  const addCustomCategory = useCallback(async (cat) => {
    const newCat = { ...cat, id: `custom-${Date.now()}` };
    const updated = [...customCategories, newCat];
    setCustomCategories(updated);
    await saveCustomCategories(updated);
    return newCat;
  }, [customCategories]);

  const deleteCustomCategory = useCallback(async (id) => {
    const updated = customCategories.filter(c => c.id !== id);
    setCustomCategories(updated);
    await saveCustomCategories(updated);
  }, [customCategories]);
 // Oculta una categoría fija (no se puede borrar del código, se esconde)
const hideCategory = useCallback(async (id) => {
  const updated = [...hiddenCategories, id];
  setHiddenCategories(updated);
  await saveHiddenCategories(updated);
 }, [hiddenCategories]);

 const unhideCategory = useCallback(async (id) => {
 const updated = hiddenCategories.filter(h => h !== id);
   setHiddenCategories(updated);
  await saveHiddenCategories(updated);
 }, [hiddenCategories]);
  return (
    <FinanceContext.Provider value={{
transactions, budgets, debts, goals, customCategories, hiddenCategories, loading,
      addTransaction, editTransaction, deleteTransaction, moveTransactionsCategory,
      addBudget, editBudget, deleteBudget,
      addDebt, editDebt, deleteDebt,
      addGoal, editGoal, deleteGoal,
      addCustomCategory, deleteCustomCategory,
      hideCategory, unhideCategory,
    }}>
      {children}
    </FinanceContext.Provider>
  );
}

export const useFinanceContext = () => useContext(FinanceContext);