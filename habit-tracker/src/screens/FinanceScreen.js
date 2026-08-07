import React, { useState, useMemo, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Switch,
  Keyboard, TouchableWithoutFeedback, Pressable,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useFinanceContext } from '../context/FinanceContext';
import { colors } from '../theme/colors';
import { useSettings } from '../context/SettingsContext';
import { getText } from '../utils/i18n';
import { useKeyboardOffset, useKeyboardVisible } from '../hooks/useKeyboardOffset';
import { TX_CATEGORIES, GOAL_EMOJIS, currentMonth, txMonth, fmtMoney, parseAmount, getAllCategories } from '../components/finance/financeUtils';
import FinanceTab from '../components/finance/FinanceTab';
import DeudasMetasTab from '../components/finance/DeudasMetasTab';
import CategoryPicker from '../components/finance/CategoryPicker';

const prevMonthOf = (m) => {
  const d = new Date(`${m}-01`);
  d.setMonth(d.getMonth() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const nextMonthOf = (m) => {
  const d = new Date(`${m}-01`);
  d.setMonth(d.getMonth() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

function TxModal({ visible, onClose, editing, selectedMonth, presetCategory }) {
  const { addTransaction, editTransaction, transactions, budgets } = useFinanceContext();
  const { settings } = useSettings();
  const t = (key) => getText(key, settings.language);
  const insets = useSafeAreaInsets();
  const kbHeightFallback = useKeyboardOffset();
  const extraBottomSpace = Math.max(insets.bottom, kbHeightFallback);
  const isKeyboardVisible = useKeyboardVisible();

  const [type, setType]         = useState('gasto');
  const [amount, setAmount]     = useState('');
  const [concept, setConcept]   = useState('');
  const [category, setCategory] = useState('otro');
  const [recurring, setRecurring] = useState(false);

  useEffect(() => {
    if (visible) {
      setType(editing?.type ?? 'gasto');
      setAmount(editing?.amount?.toString() ?? '');
      setConcept(editing?.concept ?? '');
      setCategory(editing?.category ?? presetCategory ?? 'otro');
      setRecurring(editing?.recurring ?? false);
    }
  }, [visible, editing, presetCategory]);

  const reset = () => { 
    setType('gasto'); 
    setAmount(''); 
    setConcept(''); 
    setCategory('otro'); 
    setRecurring(false); 
  };
  
  const parsedAmount = parseAmount(amount);
  const isValid = amount.trim().length > 0 && parsedAmount > 0;

  const handleSave = () => {
    if (!isValid) return;
    const base = { type, amount: parsedAmount, concept: concept.trim() || category, category, recurring };
    if (editing) {
      editTransaction({ ...editing, ...base });
    } else {
      addTransaction(base);
    }
    reset(); 
    onClose();
  };

  const handleClose = () => { reset(); onClose(); };

  const budgetForCategory = budgets.find(b => b.category === category);
  const spentInCategory = useMemo(() => {
    return transactions
      .filter(tx =>
        txMonth(tx.date) === selectedMonth &&
        tx.type === 'gasto' &&
        tx.category === category &&
        tx.id !== editing?.id
      )
      .reduce((s, tx) => s + tx.amount, 0);
  }, [transactions, selectedMonth, category, editing]);

  const wouldBeSpent = spentInCategory + parsedAmount;
  const overBy = budgetForCategory ? wouldBeSpent - budgetForCategory.limit : 0;
  const remainingInCategory = budgetForCategory ? Math.max(0, budgetForCategory.limit - spentInCategory) : 0;

  if (!visible) return null;

  return (
    <View style={m.fakeModalOverlay} pointerEvents="box-none">
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={StyleSheet.absoluteFill} />
      </TouchableWithoutFeedback>

      <View style={m.sheetContainer} pointerEvents="box-none">
        <Pressable
          style={[
            m.sheet,
            isKeyboardVisible
              ? { paddingBottom: 20, marginBottom: Math.max(20, extraBottomSpace) }
              : { paddingBottom: Math.max(40, insets.bottom + 20) },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={m.topBar}>
            <TouchableOpacity onPress={handleClose}><Text style={m.cancel}>{t('cancel')}</Text></TouchableOpacity>
            <Text style={m.topTitle}>{editing ? t('editTransaction') : t('newTransaction')}</Text>
            <TouchableOpacity onPress={handleSave} disabled={!isValid}>
              <Text style={[m.save, !isValid && m.saveDisabled]}>{t('save')}</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={m.typeRow}>
              {[['gasto','↓ Gasto'], ['ingreso','↑ Ingreso']].map(([tp, label]) => (
                <TouchableOpacity key={tp} style={[m.typeBtn, type === tp && (tp === 'gasto' ? m.typeBtnGasto : m.typeBtnIngreso)]} onPress={() => { setType(tp); setCategory(tp === 'ingreso' ? 'ingresos' : 'otro'); }}>
                  <Text style={[m.typeBtnText, type === tp && { color: '#fff' }]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={m.label}>Cantidad (€)</Text>
            <TextInput style={m.input} value={amount} onChangeText={setAmount} placeholder="0,00" placeholderTextColor={colors.textMuted} keyboardType="decimal-pad" autoFocus={!editing} />

            <Text style={m.label}>Concepto</Text>
            <TextInput style={m.input} value={concept} onChangeText={setConcept} placeholder="Ej: Compra semanal" placeholderTextColor={colors.textMuted} maxLength={50} />

         {type === 'gasto' && (
    <CategoryPicker
      selected={category}
      onSelect={setCategory}
      excludeIngresos={true}
    />
  )}

            {type === 'gasto' && budgetForCategory && (
              <View style={m.budgetHint}>
                <Text style={m.budgetHintText}>
                  Disponible en esta categoría: {fmtMoney(remainingInCategory)} de {fmtMoney(budgetForCategory.limit)}
                </Text>
              </View>
            )}

            {type === 'gasto' && (
              budgetForCategory ? (
                <View style={[m.budgetHint, overBy > 0 && m.budgetHintOver]}>
                  <Text style={[m.budgetHintText, overBy > 0 && m.budgetHintTextOver]}>
                    {overBy > 0
                      ? `⚠️ Te pasarías por ${fmtMoney(overBy)}`
                      : `Llevas ${fmtMoney(wouldBeSpent)} de ${fmtMoney(budgetForCategory.limit)}`}
                  </Text>
                </View>
              ) : (
                <View style={m.budgetHint}>
                  <Text style={m.budgetHintText}>Sin presupuesto para esta categoría</Text>
                </View>
              )
            )}
  <TouchableOpacity style={m.recurringRow} onPress={() => setRecurring(!recurring)} activeOpacity={0.7}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Ionicons name="repeat" size={18} color={recurring ? colors.primary : colors.textMuted} />
      <Text style={[m.recurringText, recurring && { color: colors.primary, fontWeight: '600' }]}>
        Repetir cada mes
      </Text>
    </View>
    <Switch
      value={recurring}
      onValueChange={setRecurring}
      trackColor={{ false: colors.surfaceContainerHigh, true: colors.primaryFixed }}
      thumbColor={recurring ? colors.primary : '#fff'}
    />
  </TouchableOpacity>
          </ScrollView>
        </Pressable>
      </View>
    </View>
  );
}

function BudgetModal({ visible, onClose, editing, monthIncome, presetCategory }) {
  const { addBudget, editBudget, budgets } = useFinanceContext();
  const { settings } = useSettings();
  const t = (key) => getText(key, settings.language);
  const insets = useSafeAreaInsets();
  const kbHeightFallback = useKeyboardOffset();
  const extraBottomSpace = Math.max(insets.bottom, kbHeightFallback);
  const isKeyboardVisible = useKeyboardVisible();
  const [category, setCategory] = useState('alimentacion');
  const [limit, setLimit]       = useState('');

  useEffect(() => {
    if (visible) {
      setCategory(editing?.category ?? presetCategory ?? 'alimentacion');
      setLimit(editing?.limit?.toString() ?? '');
    }
  }, [visible, editing, presetCategory]);

  const parsedLimit = parseAmount(limit);

  // Ya existe un presupuesto para esta categoría (ignorando el que estamos editando) — red de seguridad
  const isDuplicate = !editing && budgets.some(b => b.category === category);

  const isValid = limit.trim().length > 0 && parsedLimit > 0 && !isDuplicate;

  const otherBudgetsTotal = budgets.filter(b => b.id !== editing?.id).reduce((s, b) => s + b.limit, 0);
  const availableBeforeThis = monthIncome - otherBudgetsTotal;
  const remainingAfterThis = availableBeforeThis - parsedLimit;

  const handleSave = () => {
    if (!isValid) return;
    const data = { ...(editing ?? {}), category, limit: parsedLimit };
    editing ? editBudget(data) : addBudget(data);
    onClose();
  };

  // Buscamos los datos de la categoría fija para mostrarla en modo lectura al editar
  const allCats = getAllCategories([]); // solo necesitamos emoji/label, no hace falta el picker completo aquí
  const fixedCatInfo = allCats.find(c => c.id === category);

  if (!visible) return null;

  return (
    <View style={m.fakeModalOverlay} pointerEvents="box-none">
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={StyleSheet.absoluteFill} />
      </TouchableWithoutFeedback>

      <View style={m.sheetContainer} pointerEvents="box-none">
        <Pressable
          style={[
            m.sheet,
            isKeyboardVisible
              ? { paddingBottom: 20, marginBottom: Math.max(20, extraBottomSpace) }
              : { paddingBottom: Math.max(40, insets.bottom + 20) },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={m.topBar}>
            <TouchableOpacity onPress={onClose}><Text style={m.cancel}>{t('cancel')}</Text></TouchableOpacity>
            <Text style={m.topTitle}>{editing ? t('editBudget') : t('newBudget')}</Text>
            <TouchableOpacity onPress={handleSave} disabled={!isValid}><Text style={[m.save, !isValid && m.saveDisabled]}>{t('save')}</Text></TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {monthIncome > 0 && (
              <View style={m.availableBox}>
                <Text style={m.availableLbl}>{t('availableToDistribute')}</Text>
                <Text style={[m.availableVal, { color: remainingAfterThis >= 0 ? colors.primary : '#BA1A1A' }]}>
                  {fmtMoney(remainingAfterThis)}
                </Text>
                <Text style={m.availableSub}>
                  {t('alreadyBudgeted')}: {fmtMoney(otherBudgetsTotal)} de {fmtMoney(monthIncome)}
                </Text>
              </View>
            )}

            {editing ? (
              // Editando: categoría fija, no se puede cambiar
              <View style={m.lockedCategoryRow}>
                <Text style={m.label}>Categoría</Text>
                <View style={m.lockedCategoryChip}>
                  <Text style={{ fontSize: 14 }}>{fixedCatInfo?.emoji}</Text>
                  <Text style={m.lockedCategoryText}>{fixedCatInfo?.label}</Text>
                </View>
                <Text style={m.lockedCategoryHint}>La categoría no se puede cambiar al editar. Si quieres presupuestar otra, crea un presupuesto nuevo.</Text>
              </View>
            ) : (
              // Creando: se puede elegir categoría, pero el picker ya no ofrece las que ya tienen presupuesto
              <>
                <CategoryPicker
                  selected={category}
                  onSelect={setCategory}
                  excludeIngresos={true}
                  excludeIds={budgets.map(b => b.category)}
                />
                {isDuplicate && (
                  <View style={m.budgetHintOver}>
                    <Text style={m.budgetHintTextOver}>
                      ⚠️ {fixedCatInfo?.label} ya tiene un presupuesto. Edítalo desde su categoría en vez de crear uno nuevo.
                    </Text>
                  </View>
                )}
              </>
            )}

            <Text style={m.label}>Límite mensual (€)</Text>
            <TextInput style={m.input} value={limit} onChangeText={setLimit} placeholder="200" placeholderTextColor={colors.textMuted} keyboardType="decimal-pad" autoFocus={!!editing} />
          </ScrollView>
        </Pressable>
      </View>
    </View>
  );
}

function DebtModal({ visible, onClose, editing }) {
  const { addDebt, editDebt } = useFinanceContext();
  const { settings } = useSettings();
  const t = (key) => getText(key, settings.language);
  const insets = useSafeAreaInsets();
  const kbHeightFallback = useKeyboardOffset();
  const extraBottomSpace = Math.max(insets.bottom, kbHeightFallback);
  const isKeyboardVisible = useKeyboardVisible();
  const [name, setName]     = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote]     = useState('');

  useEffect(() => {
    if (visible) {
      setName(editing?.name ?? '');
      setAmount(editing?.amount?.toString() ?? '');
      setNote(editing?.note ?? '');
    }
  }, [visible, editing]);

  const parsedAmount = parseAmount(amount);
  const isValid = name.trim().length > 0 && parsedAmount > 0;

  const handleSave = () => {
    if (!isValid) return;
    const data = { ...(editing ?? {}), name: name.trim(), amount: parsedAmount, note: note.trim() };
    editing ? editDebt(data) : addDebt(data);
    onClose();
  };

  if (!visible) return null;

  return (
    <View style={m.fakeModalOverlay} pointerEvents="box-none">
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={StyleSheet.absoluteFill} />
      </TouchableWithoutFeedback>

      <View style={m.sheetContainer} pointerEvents="box-none">
        <Pressable
          style={[
            m.sheet,
            isKeyboardVisible
              ? { paddingBottom: 20, marginBottom: Math.max(20, extraBottomSpace) }
              : { paddingBottom: Math.max(40, insets.bottom + 20) },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={m.topBar}>
            <TouchableOpacity onPress={onClose}><Text style={m.cancel}>{t('cancel')}</Text></TouchableOpacity>
            <Text style={m.topTitle}>{editing ? t('editDebt') : t('newDebt')}</Text>
            <TouchableOpacity onPress={handleSave} disabled={!isValid}><Text style={[m.save, !isValid && m.saveDisabled]}>{t('save')}</Text></TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text style={m.label}>Descripción</Text>
            <TextInput style={m.input} value={name} onChangeText={setName} placeholder="Ej: Le debo a Ana" placeholderTextColor={colors.textMuted} maxLength={50} />
            <Text style={m.label}>Cantidad (€)</Text>
            <TextInput style={m.input} value={amount} onChangeText={setAmount} placeholder="0,00" placeholderTextColor={colors.textMuted} keyboardType="decimal-pad" />
            <Text style={m.label}>Nota (opcional)</Text>
            <TextInput style={m.input} value={note} onChangeText={setNote} placeholder="Ej: Desde marzo 2026" placeholderTextColor={colors.textMuted} maxLength={80} />
          </ScrollView>
        </Pressable>
      </View>
    </View>
  );
}

function QuickExpenseModal({ visible, onClose, category, selectedMonth }) {
  const { addTransaction, transactions, budgets } = useFinanceContext();
  const [amount, setAmount]   = useState('');
  const [concept, setConcept] = useState('');
  const insets = useSafeAreaInsets();
  const kbHeightFallback = useKeyboardOffset();
  const extraBottomSpace = Math.max(insets.bottom, kbHeightFallback);
  const isKeyboardVisible = useKeyboardVisible();

  useEffect(() => {
    if (visible) { setAmount(''); setConcept(''); }
  }, [visible]);

  const cat = TX_CATEGORIES.find(c => c.id === category) ?? TX_CATEGORIES[TX_CATEGORIES.length - 1];
  const budgetForCategory = budgets.find(b => b.category === category);

  const spentInCategory = useMemo(() => {
    return transactions
      .filter(tx => txMonth(tx.date) === selectedMonth && tx.type === 'gasto' && tx.category === category)
      .reduce((s, tx) => s + tx.amount, 0);
  }, [transactions, selectedMonth, category]);

  const parsedAmount = parseAmount(amount);
  const wouldBeSpent = spentInCategory + parsedAmount;
  const overBy = budgetForCategory ? wouldBeSpent - budgetForCategory.limit : 0;
  const remaining = budgetForCategory ? Math.max(0, budgetForCategory.limit - spentInCategory) : 0;

  const isValid = amount.trim().length > 0 && parsedAmount > 0;

  const handleSave = () => {
    if (!isValid) return;
    addTransaction({ type: 'gasto', amount: parsedAmount, concept: concept.trim() || cat.label, category, recurring: false });
    onClose();
  };

  if (!visible) return null;

  return (
    <View style={m.fakeModalOverlay} pointerEvents="box-none">
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={StyleSheet.absoluteFill} />
      </TouchableWithoutFeedback>

      <View style={m.sheetContainer} pointerEvents="box-none">
        <Pressable
          style={[
            m.sheet,
            isKeyboardVisible
              ? { paddingBottom: 20, marginBottom: Math.max(20, extraBottomSpace) }
              : { paddingBottom: Math.max(40, insets.bottom + 20) },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={m.topBar}>
            <TouchableOpacity onPress={onClose}><Text style={m.cancel}>Cancelar</Text></TouchableOpacity>
            <Text style={m.topTitle}>{cat.emoji} {cat.label}</Text>
            <TouchableOpacity onPress={handleSave} disabled={!isValid}>
              <Text style={[m.save, !isValid && m.saveDisabled]}>Guardar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {budgetForCategory && (
              <View style={m.budgetHint}>
                <Text style={m.budgetHintText}>
                  Disponible: {fmtMoney(remaining)} de {fmtMoney(budgetForCategory.limit)}
                </Text>
              </View>
            )}

            <Text style={m.label}>Cantidad (€)</Text>
            <TextInput
              style={m.input}
              value={amount}
              onChangeText={setAmount}
              placeholder="0,00"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              autoFocus
            />

            <Text style={m.label}>Concepto (opcional)</Text>
            <TextInput
              style={m.input}
              value={concept}
              onChangeText={setConcept}
              placeholder={`Ej: Compra en ${cat.label.toLowerCase()}`}
              placeholderTextColor={colors.textMuted}
              maxLength={50}
            />

            {budgetForCategory && amount.length > 0 && (
              <View style={[m.budgetHint, overBy > 0 && m.budgetHintOver]}>
                <Text style={[m.budgetHintText, overBy > 0 && m.budgetHintTextOver]}>
                  {overBy > 0
                    ? `⚠️ Te pasarías por ${fmtMoney(overBy)}`
                    : `Quedarían ${fmtMoney(remaining - parsedAmount)} disponibles`}
                </Text>
              </View>
            )}
          </ScrollView>
        </Pressable>
      </View>
    </View>
  );
}

function GoalModal({ visible, onClose, editing }) {
  const { addGoal, editGoal } = useFinanceContext();
  const { settings } = useSettings();
  const t = (key) => getText(key, settings.language);
  const insets = useSafeAreaInsets();
  const kbHeightFallback = useKeyboardOffset();
  const extraBottomSpace = Math.max(insets.bottom, kbHeightFallback);
  const isKeyboardVisible = useKeyboardVisible();
  const [name, setName]     = useState('');
  const [target, setTarget] = useState('');
  const [saved, setSaved]   = useState('');
  const [emoji, setEmoji]   = useState('🎯');

  useEffect(() => {
    if (visible) {
      setName(editing?.name ?? '');
      setTarget(editing?.target?.toString() ?? '');
      setSaved(editing?.saved?.toString() ?? '0');
      setEmoji(editing?.emoji ?? '🎯');
    }
  }, [visible, editing]);

  const parsedTarget = parseAmount(target);
  const isValid = name.trim().length > 0 && parsedTarget > 0;

  const handleSave = () => {
    if (!isValid) return;
    const data = { ...(editing ?? {}), name: name.trim(), target: parsedTarget, saved: parseAmount(saved) || 0, emoji };
    editing ? editGoal(data) : addGoal(data);
    onClose();
  };

  if (!visible) return null;

  return (
    <View style={m.fakeModalOverlay} pointerEvents="box-none">
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={StyleSheet.absoluteFill} />
      </TouchableWithoutFeedback>

      <View style={m.sheetContainer} pointerEvents="box-none">
        <Pressable
          style={[
            m.sheet,
            isKeyboardVisible
              ? { paddingBottom: 20, marginBottom: Math.max(20, extraBottomSpace) }
              : { paddingBottom: Math.max(40, insets.bottom + 20) },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={m.topBar}>
            <TouchableOpacity onPress={onClose}><Text style={m.cancel}>{t('cancel')}</Text></TouchableOpacity>
            <Text style={m.topTitle}>{editing ? t('editGoal') : t('newGoal')}</Text>
            <TouchableOpacity onPress={handleSave} disabled={!isValid}><Text style={[m.save, !isValid && m.saveDisabled]}>{t('save')}</Text></TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text style={m.label}>Emoji</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {GOAL_EMOJIS.map(e => (
                  <TouchableOpacity key={e} style={[m.emojiBtn, emoji === e && m.emojiBtnActive]} onPress={() => setEmoji(e)}>
                    <Text style={{ fontSize: 22 }}>{e}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <Text style={m.label}>Nombre del objetivo</Text>
            <TextInput style={m.input} value={name} onChangeText={setName} placeholder="Ej: Viaje a Japón" placeholderTextColor={colors.textMuted} maxLength={50} />
            <Text style={m.label}>Meta (€)</Text>
            <TextInput style={m.input} value={target} onChangeText={setTarget} placeholder="3000" placeholderTextColor={colors.textMuted} keyboardType="decimal-pad" />
            <Text style={m.label}>Ya ahorrado (€)</Text>
            <TextInput style={m.input} value={saved} onChangeText={setSaved} placeholder="0" placeholderTextColor={colors.textMuted} keyboardType="decimal-pad" />
          </ScrollView>
        </Pressable>
      </View>
    </View>
  );
}

export default function FinanceScreen() {
  const navigation = useNavigation();
  const { settings } = useSettings();
  const { transactions } = useFinanceContext();

  const [tab, setTab]                     = useState('finanzas');
  const [selectedMonth, setSelectedMonth] = useState(currentMonth());
  const [txModal, setTxModal]             = useState(false);
  const [editingTx, setEditingTx]         = useState(null);
  const [presetCategory, setPresetCategory] = useState(null);
  const [budgetModal, setBudgetModal]     = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [presetBudgetCategory, setPresetBudgetCategory] = useState(null);
  const [debtModal, setDebtModal]         = useState(false);
  const [editingDebt, setEditingDebt]     = useState(null);
  const [goalModal, setGoalModal]         = useState(false);
  const [editingGoal, setEditingGoal]     = useState(null);
  
  const [quickExpenseModal, setQuickExpenseModal] = useState(false);
  const [quickExpenseCategory, setQuickExpenseCategory] = useState(null);

  const monthIncome = useMemo(() => {
    return transactions
      .filter(t => txMonth(t.date) === selectedMonth && t.type === 'ingreso')
      .reduce((s, t) => s + t.amount, 0);
  }, [transactions, selectedMonth]);

  const handleFAB = () => {
    if (tab === 'finanzas') { setEditingTx(null); setPresetCategory(null); setTxModal(true); }
    else if (tab === 'deudas') setDebtModal(true);
  };

  const openAddTxForCategory = (categoryId) => {
    setQuickExpenseCategory(categoryId);
    setQuickExpenseModal(true);
  };

  const handleAddBudget = (categoryId) => {
    setEditingBudget(null);
    setPresetBudgetCategory(categoryId ?? null);
    setBudgetModal(true);
  };

  const TABS = [
    { id: 'finanzas', label: getText('summary', settings.language) },
    { id: 'deudas',   label: getText('debtsAndGoals', settings.language) },
  ];

  return (
    <SafeAreaView style={s.container} edges={['top', 'left', 'right']}>
      <View style={s.header}>
        <Text style={s.title}>{getText('finance', settings.language)}</Text>
        <TouchableOpacity style={s.settingsBtn} onPress={() => navigation.navigate('Settings')}>
          <Ionicons name="settings-outline" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <View style={s.tabRow}>
        {TABS.map(({ id, label }) => (
          <TouchableOpacity key={id} style={[s.tabBtn, tab === id && s.tabBtnActive]} onPress={() => setTab(id)}>
            <Text style={[s.tabText, tab === id && s.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'finanzas' && (
        <FinanceTab
          selectedMonth={selectedMonth}
          onPrevMonth={() => setSelectedMonth(prevMonthOf(selectedMonth))}
          onNextMonth={() => setSelectedMonth(nextMonthOf(selectedMonth))}
          onEditTx={(tx) => { setEditingTx(tx); setPresetCategory(null); setTxModal(true); }}
          onAddBudget={handleAddBudget}
          onEditBudget={(b) => { setEditingBudget(b); setBudgetModal(true); }}
          onAddTxForCategory={openAddTxForCategory}
        />
      )}
      {tab === 'deudas' && (
        <DeudasMetasTab
          onAddDebt={() => { setEditingDebt(null); setDebtModal(true); }}
          onAddGoal={() => { setEditingGoal(null); setGoalModal(true); }}
          onEditDebt={(d) => { setEditingDebt(d); setDebtModal(true); }}
          onEditGoal={(g) => { setEditingGoal(g); setGoalModal(true); }}
        />
      )}

      <TouchableOpacity style={s.fab} onPress={handleFAB} activeOpacity={0.85}>
        <Ionicons name="add" size={28} color={colors.onPrimary} />
      </TouchableOpacity>

      <TxModal
        visible={txModal}
        onClose={() => { setTxModal(false); setEditingTx(null); setPresetCategory(null); }}
        editing={editingTx}
        selectedMonth={selectedMonth}
        presetCategory={presetCategory}
      />
      <BudgetModal
        visible={budgetModal}
        onClose={() => { setBudgetModal(false); setEditingBudget(null); setPresetBudgetCategory(null); }}
        editing={editingBudget}
        monthIncome={monthIncome}
        presetCategory={presetBudgetCategory}
      />
      <QuickExpenseModal
        visible={quickExpenseModal}
        onClose={() => { setQuickExpenseModal(false); setQuickExpenseCategory(null); }}
        category={quickExpenseCategory}
        selectedMonth={selectedMonth}
      />
      <DebtModal visible={debtModal} onClose={() => { setDebtModal(false); setEditingDebt(null); }} editing={editingDebt} />
      <GoalModal visible={goalModal} onClose={() => { setGoalModal(false); setEditingGoal(null); }} editing={editingGoal} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container:    { flex: 1, backgroundColor: colors.background },
  header:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10 },
  title:        { fontSize: 26, fontWeight: 'bold', color: colors.text },
  settingsBtn:  { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
  tabRow:       { flexDirection: 'row', gap: 6, paddingHorizontal: 16, marginBottom: 4 },
  tabBtn:       { flex: 1, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.surfaceContainer, alignItems: 'center' },
  tabBtnActive: { backgroundColor: colors.primary },
  tabText:      { color: colors.textMuted, fontSize: 11 },
  tabTextActive:{ color: colors.onPrimary, fontWeight: '600' },
  fab:          { position: 'absolute', bottom: 24, right: 20, width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
});

const m = StyleSheet.create({
  lockedCategoryRow:    { marginTop: 14, marginBottom: 8 },
  lockedCategoryChip:   { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surfaceContainer, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, alignSelf: 'flex-start', marginTop: 6 },
  lockedCategoryText:   { fontSize: 12, color: colors.text, fontWeight: '500' },
  lockedCategoryHint:   { fontSize: 10, color: colors.textMuted, marginTop: 6 },
  budgetHint:         { backgroundColor: colors.surfaceContainer, borderRadius: 10, padding: 10, marginBottom: 8 },
  budgetHintOver:     { backgroundColor: '#FBECEC', borderRadius: 10, padding: 10, marginBottom: 8 },
  budgetHintText:     { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  budgetHintTextOver: { color: '#BA1A1A', fontWeight: '600', fontSize: 12, textAlign: 'center' },
  // Sustituye a <Modal> nativo en los formularios con teclado: en Android,
  // <Modal> abre una ventana Dialog aparte que no gestiona bien el teclado.
  // Al ser una vista normal (position: absolute) en vez de una ventana
  // aparte, vive en la misma ventana que el resto de la pantalla.
  // Tampoco se usa KeyboardAvoidingView: con edgeToEdgeEnabled (app.json) la
  // ventana ya no se redimensiona ni se desplaza sola al aparecer el
  // teclado, así que compensamos a mano con useKeyboardOffset (marginBottom
  // en la hoja) en vez de depender de un comportamiento del SO que aquí no
  // se dispara de forma fiable.
  fakeModalOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
    zIndex: 999,
    elevation: 999,
  },
  sheetContainer: { flex: 1, justifyContent: 'flex-end' },
  sheet:          { backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '85%' },
  topBar:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  cancel:         { color: colors.textMuted, fontSize: 15 },
  topTitle:       { color: colors.text, fontSize: 16, fontWeight: '600' },
  save:           { color: colors.primary, fontSize: 15, fontWeight: '600' },
  saveDisabled:   { opacity: 0.3 },
  label:          { color: colors.textMuted, fontSize: 12, marginBottom: 8, marginTop: 14 },
  input:          { backgroundColor: colors.surfaceContainer, color: colors.text, borderRadius: 12, padding: 14, fontSize: 15 },
  typeRow:        { flexDirection: 'row', gap: 10 },
  typeBtn:        { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.surfaceContainer, alignItems: 'center' },
  typeBtnGasto:   { backgroundColor: '#BA1A1A' },
  typeBtnIngreso: { backgroundColor: colors.primary },
  typeBtnText:    { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  emojiBtn:       { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
  emojiBtnActive: { backgroundColor: colors.primaryFixed },
recurringRow: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  paddingVertical: 12,
  marginTop: 6,
  borderTopWidth: 0.5,
  borderTopColor: colors.surfaceContainerHigh,
},  recurringText:  { fontSize: 14, color: colors.textMuted },
  availableBox:   { backgroundColor: colors.primaryFixed, borderRadius: 14, padding: 14, marginBottom: 6 },
  availableLbl:   { fontSize: 11, color: colors.textMuted, marginBottom: 4 },
  availableVal:   { fontSize: 20, fontWeight: '700' },
  availableSub:   { fontSize: 11, color: colors.textMuted, marginTop: 4 },
});