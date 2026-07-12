import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, ScrollView, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFinanceContext } from '../context/FinanceContext';
import { colors } from '../theme/colors';
import { TX_CATEGORIES, GOAL_EMOJIS, currentMonth } from '../components/finance/financeUtils';
import ResumenTab    from '../components/finance/ResumenTab';
import GastosTab     from '../components/finance/GastosTab';
import DeudasMetasTab from '../components/finance/DeudasMetasTab';

// ── Helpers mes ────────────────────────────────────────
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

// ── Modal transacción ──────────────────────────────────
function TxModal({ visible, onClose }) {
  const { addTransaction, transactions } = useFinanceContext();
  const [type, setType]         = useState('gasto');
  const [amount, setAmount]     = useState('');
  const [concept, setConcept]   = useState('');
  const [category, setCategory] = useState('otro');
  const [recurring, setRecurring] = useState(false);

  const reset = () => { setType('gasto'); setAmount(''); setConcept(''); setCategory('otro'); setRecurring(false); };
  const isValid = amount.trim().length > 0 && !isNaN(Number(amount)) && Number(amount) > 0;

  const handleSave = () => {
    if (!isValid) return;
    addTransaction({ type, amount: Number(amount), concept: concept.trim() || category, category, recurring });
    reset(); onClose();
  };

  const gastoCategories = TX_CATEGORIES.filter(c => c.id !== 'ingresos');
  const ingresoCategories = TX_CATEGORIES.filter(c => c.id === 'ingresos' || c.id === 'otro');

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => { reset(); onClose(); }}>
      <View style={m.overlay}>
        <View style={m.sheet}>
          <View style={m.topBar}>
            <TouchableOpacity onPress={() => { reset(); onClose(); }}><Text style={m.cancel}>Cancelar</Text></TouchableOpacity>
            <Text style={m.topTitle}>Nueva transacción</Text>
            <TouchableOpacity onPress={handleSave} disabled={!isValid}><Text style={[m.save, !isValid && m.saveDisabled]}>Guardar</Text></TouchableOpacity>
          </View>

          <View style={m.typeRow}>
            {[['gasto','↓ Gasto'], ['ingreso','↑ Ingreso']].map(([t, label]) => (
              <TouchableOpacity key={t} style={[m.typeBtn, type === t && (t === 'gasto' ? m.typeBtnGasto : m.typeBtnIngreso)]} onPress={() => { setType(t); setCategory(t === 'ingreso' ? 'ingresos' : 'otro'); }}>
                <Text style={[m.typeBtnText, type === t && { color: '#fff' }]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={m.label}>Cantidad (€)</Text>
          <TextInput style={m.input} value={amount} onChangeText={setAmount} placeholder="0.00" placeholderTextColor={colors.textMuted} keyboardType="decimal-pad" autoFocus />

          <Text style={m.label}>Concepto</Text>
          <TextInput style={m.input} value={concept} onChangeText={setConcept} placeholder="Ej: Compra semanal" placeholderTextColor={colors.textMuted} maxLength={50} />

          <Text style={m.label}>Categoría</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(type === 'ingreso' ? ingresoCategories : gastoCategories).map(c => (
                <TouchableOpacity key={c.id} style={[m.catChip, category === c.id && m.catChipActive]} onPress={() => setCategory(c.id)}>
                  <Text style={m.catEmoji}>{c.emoji}</Text>
                  <Text style={[m.catText, category === c.id && { color: colors.primary }]}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <TouchableOpacity style={m.recurringRow} onPress={() => setRecurring(!recurring)}>
            <Ionicons name={recurring ? 'repeat' : 'repeat-outline'} size={20} color={recurring ? colors.primary : colors.textMuted} />
            <Text style={[m.recurringText, recurring && { color: colors.primary }]}>Gasto/ingreso recurrente mensual</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ── Modal presupuesto ──────────────────────────────────
function BudgetModal({ visible, onClose, editing }) {
  const { addBudget, editBudget } = useFinanceContext();
  const [category, setCategory] = useState('alimentacion');
  const [limit, setLimit]       = useState('');

  React.useEffect(() => {
    if (visible) { setCategory(editing?.category ?? 'alimentacion'); setLimit(editing?.limit?.toString() ?? ''); }
  }, [visible]);

  const isValid = limit.trim().length > 0 && !isNaN(Number(limit)) && Number(limit) > 0;
  const cats = TX_CATEGORIES.filter(c => c.id !== 'ingresos');

  const handleSave = () => {
    if (!isValid) return;
    const data = { ...(editing ?? {}), category, limit: Number(limit) };
    editing ? editBudget(data) : addBudget(data);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={m.overlay}>
        <View style={m.sheet}>
          <View style={m.topBar}>
            <TouchableOpacity onPress={onClose}><Text style={m.cancel}>Cancelar</Text></TouchableOpacity>
            <Text style={m.topTitle}>{editing ? 'Editar presupuesto' : 'Nuevo presupuesto'}</Text>
            <TouchableOpacity onPress={handleSave} disabled={!isValid}><Text style={[m.save, !isValid && m.saveDisabled]}>Guardar</Text></TouchableOpacity>
          </View>
          <Text style={m.label}>Categoría</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {cats.map(c => (
                <TouchableOpacity key={c.id} style={[m.catChip, category === c.id && m.catChipActive]} onPress={() => setCategory(c.id)}>
                  <Text style={m.catEmoji}>{c.emoji}</Text>
                  <Text style={[m.catText, category === c.id && { color: colors.primary }]}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
          <Text style={m.label}>Límite mensual (€)</Text>
          <TextInput style={m.input} value={limit} onChangeText={setLimit} placeholder="200" placeholderTextColor={colors.textMuted} keyboardType="decimal-pad" />
        </View>
      </View>
    </Modal>
  );
}

// ── Modal deuda ────────────────────────────────────────
function DebtModal({ visible, onClose, editing }) {
  const { addDebt, editDebt } = useFinanceContext();
  const [name, setName]     = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote]     = useState('');

  React.useEffect(() => {
    if (visible) { setName(editing?.name ?? ''); setAmount(editing?.amount?.toString() ?? ''); setNote(editing?.note ?? ''); }
  }, [visible]);

  const isValid = name.trim().length > 0 && !isNaN(Number(amount)) && Number(amount) > 0;

  const handleSave = () => {
    if (!isValid) return;
    const data = { ...(editing ?? {}), name: name.trim(), amount: Number(amount), note: note.trim() };
    editing ? editDebt(data) : addDebt(data);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={m.overlay}>
        <View style={m.sheet}>
          <View style={m.topBar}>
            <TouchableOpacity onPress={onClose}><Text style={m.cancel}>Cancelar</Text></TouchableOpacity>
            <Text style={m.topTitle}>{editing ? 'Editar deuda' : 'Nueva deuda'}</Text>
            <TouchableOpacity onPress={handleSave} disabled={!isValid}><Text style={[m.save, !isValid && m.saveDisabled]}>Guardar</Text></TouchableOpacity>
          </View>
          <Text style={m.label}>Descripción</Text>
          <TextInput style={m.input} value={name} onChangeText={setName} placeholder="Ej: Le debo a Ana" placeholderTextColor={colors.textMuted} maxLength={50} />
          <Text style={m.label}>Cantidad (€)</Text>
          <TextInput style={m.input} value={amount} onChangeText={setAmount} placeholder="0.00" placeholderTextColor={colors.textMuted} keyboardType="decimal-pad" />
          <Text style={m.label}>Nota (opcional)</Text>
          <TextInput style={m.input} value={note} onChangeText={setNote} placeholder="Ej: Desde marzo 2026" placeholderTextColor={colors.textMuted} maxLength={80} />
        </View>
      </View>
    </Modal>
  );
}

// ── Modal objetivo ─────────────────────────────────────
function GoalModal({ visible, onClose, editing }) {
  const { addGoal, editGoal } = useFinanceContext();
  const [name, setName]     = useState('');
  const [target, setTarget] = useState('');
  const [saved, setSaved]   = useState('');
  const [emoji, setEmoji]   = useState('🎯');

  React.useEffect(() => {
    if (visible) { setName(editing?.name ?? ''); setTarget(editing?.target?.toString() ?? ''); setSaved(editing?.saved?.toString() ?? '0'); setEmoji(editing?.emoji ?? '🎯'); }
  }, [visible]);

  const isValid = name.trim().length > 0 && !isNaN(Number(target)) && Number(target) > 0;

  const handleSave = () => {
    if (!isValid) return;
    const data = { ...(editing ?? {}), name: name.trim(), target: Number(target), saved: Number(saved) || 0, emoji };
    editing ? editGoal(data) : addGoal(data);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={m.overlay}>
        <View style={m.sheet}>
          <View style={m.topBar}>
            <TouchableOpacity onPress={onClose}><Text style={m.cancel}>Cancelar</Text></TouchableOpacity>
            <Text style={m.topTitle}>{editing ? 'Editar objetivo' : 'Nuevo objetivo'}</Text>
            <TouchableOpacity onPress={handleSave} disabled={!isValid}><Text style={[m.save, !isValid && m.saveDisabled]}>Guardar</Text></TouchableOpacity>
          </View>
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
        </View>
      </View>
    </Modal>
  );
}

// ── Pantalla principal ─────────────────────────────────
export default function FinanceScreen() {
  const [tab, setTab]                   = useState('resumen');
  const [selectedMonth, setSelectedMonth] = useState(currentMonth());
  const [txModal, setTxModal]           = useState(false);
  const [budgetModal, setBudgetModal]   = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [debtModal, setDebtModal]       = useState(false);
  const [editingDebt, setEditingDebt]   = useState(null);
  const [goalModal, setGoalModal]       = useState(false);
  const [editingGoal, setEditingGoal]   = useState(null);

  const handleFAB = () => {
    if (tab === 'resumen') setTxModal(true);
    else if (tab === 'gastos') { setEditingBudget(null); setBudgetModal(true); }
    else if (tab === 'deudas') setDebtModal(true);
  };

  const TABS = [
    { id: 'resumen', label: 'Resumen' },
    { id: 'gastos',  label: 'Gastos' },
    { id: 'deudas',  label: 'Deudas y metas' },
  ];

  return (
    <SafeAreaView style={s.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.title}>Finanzas</Text>
        <TouchableOpacity style={s.settingsBtn}>
          <Ionicons name="settings-outline" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={s.tabRow}>
        {TABS.map(({ id, label }) => (
          <TouchableOpacity key={id} style={[s.tabBtn, tab === id && s.tabBtnActive]} onPress={() => setTab(id)}>
            <Text style={[s.tabText, tab === id && s.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Contenido */}
      {tab === 'resumen' && (
        <ResumenTab
          selectedMonth={selectedMonth}
          onPrevMonth={() => setSelectedMonth(prevMonthOf(selectedMonth))}
          onNextMonth={() => setSelectedMonth(nextMonthOf(selectedMonth))}
        />
      )}
      {tab === 'gastos' && (
        <GastosTab
          selectedMonth={selectedMonth}
          onPrevMonth={() => setSelectedMonth(prevMonthOf(selectedMonth))}
          onNextMonth={() => setSelectedMonth(nextMonthOf(selectedMonth))}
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

      {/* FAB */}
      <TouchableOpacity style={s.fab} onPress={handleFAB} activeOpacity={0.85}>
        <Ionicons name="add" size={28} color={colors.onPrimary} />
      </TouchableOpacity>

      {/* Modales */}
      <TxModal visible={txModal} onClose={() => setTxModal(false)} />
      <BudgetModal visible={budgetModal} onClose={() => { setBudgetModal(false); setEditingBudget(null); }} editing={editingBudget} />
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
  overlay:        { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet:          { backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 40 },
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
  catChip:        { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.surfaceContainer },
  catChipActive:  { backgroundColor: colors.primaryFixed },
  catEmoji:       { fontSize: 14 },
  catText:        { fontSize: 12, color: colors.textMuted },
  emojiBtn:       { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
  emojiBtnActive: { backgroundColor: colors.primaryFixed },
  recurringRow:   { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surfaceContainer, borderRadius: 12, padding: 14, marginTop: 4 },
  recurringText:  { fontSize: 14, color: colors.textMuted },
});