import React, { useMemo, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useHabitsContext as useHabits } from '../context/HabitsContext';
import { useBooksContext } from '../context/BooksContext';
import { useFinanceContext } from '../context/FinanceContext';

const USER_NAME = 'Rowan';

const PHRASES = [
  'Respira profundo y sigue adelante.',
  'Un pequeño paso hoy es progreso.',
  'La constancia vence lo que parece imposible.',
  'La paz viene del interior. No la busques fuera.',
  'Cada día es una nueva oportunidad.',
];

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Buen día';
  if (h < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

function calcDayPercent(habits, logs, dateKey) {
  if (!habits.length) return 0;
  const dayLog = logs?.[dateKey] ?? {};
  let done = 0;
  habits.forEach(h => {
    const v = dayLog[h.id];
    if (h.type === 'boolean' && v === true) done++;
    else if (h.type === 'counter' && (v || 0) >= (h.goal || 1)) done++;
    else if (h.type === 'mood' && v) done++;
  });
  return Math.round((done / habits.length) * 100);
}

function calcStreak(habits, logs) {
  if (!habits.length || !logs) return 0;
  let streak = 0;
  const cursor = new Date();
  const todayKey = cursor.toISOString().split('T')[0];
  if (calcDayPercent(habits, logs, todayKey) < 100) cursor.setDate(cursor.getDate() - 1);
  while (true) {
    const key = cursor.toISOString().split('T')[0];
    if (calcDayPercent(habits, logs, key) === 100) { streak++; cursor.setDate(cursor.getDate() - 1); }
    else break;
  }
  return streak;
}

const currentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const fmtMoney = (n) => {
  const abs = Math.abs(Number(n) || 0);
  return abs >= 1000 ? `${(abs / 1000).toFixed(1).replace('.0', '')}k€` : `${abs}€`;
};

// ── Card de agua ──────────────────────────────────────
function WaterCard({ habits, logs, selectedDate, logHabit }) {
  const waterHabit = habits.find(h =>
    h.name?.toLowerCase().includes('agua') && h.type === 'counter'
  );
  if (!waterHabit) return null;

  const current = logs?.[selectedDate]?.[waterHabit.id] || 0;
  const goal = waterHabit.goal || 8;

  return (
    <View style={s.waterCard}>
      <View style={s.waterTop}>
        <View>
          <Text style={s.waterLbl}>💧 HIDRATACIÓN</Text>
          <Text style={s.waterVal}>{current} vasos</Text>
          <Text style={s.waterSub}>Objetivo: {goal} vasos</Text>
        </View>
        <View style={s.waterControls}>
          <TouchableOpacity
            style={s.waterBtnMinus}
            onPress={() => { if (current > 0) logHabit(waterHabit.id, current - 1, selectedDate); }}
          >
            <Text style={s.waterBtnMinusText}>−</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={s.waterBtnPlus}
            onPress={() => { if (current < goal) logHabit(waterHabit.id, current + 1, selectedDate); }}
          >
            <Text style={s.waterBtnPlusText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>
      {/* Líneas verticales */}
      <View style={s.linesRow}>
        {Array.from({ length: goal }).map((_, i) => (
          <View key={i} style={[s.line, i < current ? s.lineFilled : s.lineEmpty]} />
        ))}
      </View>
    </View>
  );
}

// ── HabitItem (mismo estilo que Habits screen) ────────
function HabitItem({ item, value, onLog, onEdit, onDelete }) {
  const isDone =
    item.type === 'boolean' ? value === true
    : item.type === 'counter' ? (value || 0) >= (item.goal || 1)
    : !!value;

  return (
    <TouchableOpacity
      style={s.habitItem}
      activeOpacity={0.85}
      onPress={() => onEdit(item)}
      onLongPress={() => onDelete(item)}
    >
      <View style={[s.habitIconWrap, { backgroundColor: `${item.color}26` }]}>
        <Text style={s.habitEmoji}>{item.emoji}</Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text style={s.habitName}>{item.name}</Text>
        {item.type === 'counter' && (
          <Text style={s.habitSub}>{value || 0} / {item.goal} {item.unit}</Text>
        )}
        {item.type === 'mood' && (
          <Text style={s.habitSub}>{value ? `Ánimo: ${value}` : 'Registro de ánimo'}</Text>
        )}
        {item.type === 'boolean' && (
          <Text style={s.habitSub}>Hábito diario</Text>
        )}
        {!!item.reminder && (
          <View style={s.alarmRow}>
            <Ionicons name="alarm-outline" size={12} color={colors.textMuted} />
            <Text style={s.alarmText}>{item.reminder}</Text>
          </View>
        )}
      </View>

      {item.type === 'boolean' && (
        <TouchableOpacity onPress={() => onLog(!value)} activeOpacity={0.7}>
          <Ionicons
            name={isDone ? 'checkmark-circle' : 'ellipse-outline'}
            size={28}
            color={isDone ? '#5DCAA5' : colors.textMuted}
          />
        </TouchableOpacity>
      )}

      {item.type === 'counter' && (
        <View style={s.counterWrapper}>
          <TouchableOpacity
            style={s.counterBtn}
            onPress={() => { const cur = value || 0; if (cur > 0) onLog(cur - 1); }}
          >
            <Ionicons name="remove" size={14} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.counterBtn, { backgroundColor: colors.primary + '15' }]}
            onPress={() => onLog((value || 0) + 1)}
          >
            <Ionicons name="add" size={14} color={colors.primary} />
          </TouchableOpacity>
        </View>
      )}

      {item.type === 'mood' && (
        <View style={s.moodWrapper}>
          {['😞', '😐', '🙂', '😄'].map(m => (
            <TouchableOpacity key={m} onPress={() => onLog(value === m ? null : m)}>
              <Text style={{ fontSize: 18, opacity: value === m ? 1 : 0.3 }}>{m}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </TouchableOpacity>
  );
}

// ── HomeScreen ────────────────────────────────────────
export default function HomeScreen() {
  const navigation = useNavigation();
  const { habits, loading, logHabit, deleteHabit, logs } = useHabits();
  const { books } = useBooksContext();
  const { transactions } = useFinanceContext();

  const todayKey = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [showAllHabits, setShowAllHabits] = useState(false);

  const phrase = useMemo(() => PHRASES[Math.floor(Math.random() * PHRASES.length)], []);
  const readingNow = books.find(b => b.status === 'leyendo');
  const readingPct = readingNow?.totalPages
    ? Math.min(100, Math.round((readingNow.pagesRead / readingNow.totalPages) * 100))
    : null;

  const thisMonth = currentMonth();
  const monthTx = transactions.filter(t => t.date?.slice(0, 7) === thisMonth);
  const totalIncome  = monthTx.filter(t => t.type === 'ingreso').reduce((s, t) => s + t.amount, 0);
  const totalExpense = monthTx.filter(t => t.type === 'gasto').reduce((s, t) => s + t.amount, 0);
  const balance = totalIncome - totalExpense;

  const streak = useMemo(() => calcStreak(habits, logs), [habits, logs]);
  const percent = useMemo(() => calcDayPercent(habits, logs, selectedDate), [habits, logs, selectedDate]);

  // Hábitos sin agua (tiene su propia card)
  const habitsWithoutWater = habits.filter(
    h => !(h.name?.toLowerCase().includes('agua') && h.type === 'counter')
  );
  const visibleHabits = showAllHabits ? habitsWithoutWater : habitsWithoutWater.slice(0, 3);

  const getValueForDate = (habitId) => logs?.[selectedDate]?.[habitId] ?? null;

  const confirmDelete = (habit) => {
    Alert.alert(
      'Eliminar hábito',
      `¿Quieres eliminar "${habit.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => deleteHabit(habit.id) },
      ]
    );
  };

  // Semana
  const weekDays = useMemo(() => {
    const labels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
    const now = new Date();
    const mondayOffset = (now.getDay() + 6) % 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() - mondayOffset);
    return labels.map((label, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return {
        key: `${label}-${i}`, label,
        day: d.getDate(),
        dateKey: d.toISOString().split('T')[0],
        isToday: d.toDateString() === now.toDateString(),
      };
    });
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={s.container}>
        <Text style={s.loading}>Cargando...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.container} edges={['top', 'left', 'right']}>
      <FlatList
        data={visibleHabits}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
        ListHeaderComponent={
          <View>
            {/* Top bar */}
            <View style={s.topBar}>
              <View style={s.topBarLeft}>
                <View style={s.avatar}>
                  <Ionicons name="leaf-outline" size={20} color={colors.primary} />
                </View>
                <Text style={s.brand}>Sentir</Text>
              </View>
              <TouchableOpacity style={s.settingsBtn} onPress={() => navigation.navigate('Settings')}>
                <Ionicons name="settings-outline" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Saludo */}
            <View style={s.greetingBlock}>
              <Text style={s.greeting}>{getGreeting()}, {USER_NAME}</Text>
              <Text style={s.phrase}>"{phrase}"</Text>
            </View>

            {/* Card grande progreso */}
            <View style={s.progressCard}>
              <View style={s.progressLeft}>
                <Text style={s.progressLbl}>RESUMEN DEL DÍA</Text>
                <Text style={s.progressVal}>{percent}%</Text>
                <Text style={s.progressSub}>
                  {habits.filter(h => {
                    const v = getValueForDate(h.id);
                    if (h.type === 'boolean') return v === true;
                    if (h.type === 'counter') return (v || 0) >= (h.goal || 1);
                    if (h.type === 'mood') return !!v;
                    return false;
                  }).length} de {habits.length} hábitos
                </Text>
                <View style={s.progressBarBg}>
                  <View style={[s.progressBarFill, { width: `${percent}%` }]} />
                </View>
              </View>
              <View style={s.streakBadge}>
                <Text style={s.streakEmoji}>🔥</Text>
                <Text style={s.streakNum}>{streak}</Text>
                <Text style={s.streakLbl}>días</Text>
              </View>
            </View>

            {/* Lectura + Finanzas */}
            <View style={s.twoCol}>
              <TouchableOpacity style={s.bookCard} onPress={() => navigation.navigate('Books')} activeOpacity={0.8}>
                <Text style={s.cardLbl}>📖 LEYENDO</Text>
                {readingNow ? (
                  <View style={s.bookRow}>
                    <View style={[s.bookCover, { backgroundColor: readingNow.color ?? colors.primary }]}>
                      <Text style={s.bookCoverLetter}>{readingNow.title?.[0]}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.bookTitle} numberOfLines={2}>{readingNow.title}</Text>
                      {readingNow.author ? <Text style={s.bookAuthor} numberOfLines={1}>{readingNow.author}</Text> : null}
                      {readingPct !== null && (
                        <>
                          <View style={s.bookProgBg}>
                            <View style={[s.bookProgFill, { width: `${readingPct}%` }]} />
                          </View>
                          <Text style={s.bookPct}>{readingPct}%</Text>
                        </>
                      )}
                    </View>
                  </View>
                ) : (
                  <Text style={s.cardEmpty}>Sin libro activo</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity style={s.financeCard} onPress={() => navigation.navigate('Finanzas')} activeOpacity={0.8}>
                <Text style={s.cardLbl}>💰 FINANZAS</Text>
                <Text style={[s.financeBalance, { color: balance >= 0 ? colors.primary : '#BA1A1A' }]}>
                  {balance >= 0 ? '+' : '-'}{fmtMoney(Math.abs(balance))}
                </Text>
                <Text style={s.financeSub}>Balance del mes</Text>
                <View style={s.financeRow}>
                  <View>
                    <Text style={s.financeItemLbl}>Ingresos</Text>
                    <Text style={[s.financeItemVal, { color: colors.primary }]}>+{fmtMoney(totalIncome)}</Text>
                  </View>
                  <View>
                    <Text style={s.financeItemLbl}>Gastos</Text>
                    <Text style={[s.financeItemVal, { color: '#BA1A1A' }]}>-{fmtMoney(totalExpense)}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            </View>

            {/* Agua */}
            <WaterCard habits={habits} logs={logs} selectedDate={selectedDate} logHabit={logHabit} />

            {/* Mini semana */}
            <View style={s.weekHeader}>
              <Text style={s.weekTitle}>Esta semana</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Week')} style={s.verTodoBtn}>
                <Text style={s.verTodoText}>Ver todo</Text>
                <Ionicons name="chevron-forward" size={14} color={colors.primary} />
              </TouchableOpacity>
            </View>
            <View style={s.weekRow}>
              {weekDays.map(d => {
                const isSelected = d.dateKey === selectedDate;
                return (
                  <TouchableOpacity key={d.key} style={s.dayCol} onPress={() => setSelectedDate(d.dateKey)}>
                    <Text style={[s.dayLetter, isSelected && s.dayLetterActive]}>{d.label}</Text>
                    <View style={[s.dayCircle, d.isToday && s.dayCircleToday, isSelected && s.dayCircleSelected]}>
                      <Text style={[s.dayNum, d.isToday && s.dayNumToday, isSelected && s.dayNumSelected]}>
                        {d.day}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Hábitos título */}
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitle}>
                {selectedDate === todayKey ? 'Hábitos de hoy' : 'Hábitos de este día'}
              </Text>
              {habitsWithoutWater.length > 3 && (
                <TouchableOpacity onPress={() => setShowAllHabits(!showAllHabits)}>
                  <Text style={s.verTodoText}>{showAllHabits ? 'Ver menos' : 'Ver todos'}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <HabitItem
            item={item}
            value={getValueForDate(item.id)}
            onLog={(val) => logHabit(item.id, val, selectedDate)}
            onEdit={(habit) => navigation.navigate('AddHabit', { habit })}
            onDelete={confirmDelete}
          />
        )}
        ListFooterComponent={
          <View style={s.quoteCard}>
            <Text style={s.quoteText}>"{phrase}"</Text>
          </View>
        }
        ListEmptyComponent={
          habitsWithoutWater.length === 0
            ? <Text style={s.empty}>No tienes hábitos todavía.</Text>
            : null
        }
      />

      <TouchableOpacity style={s.fab} onPress={() => navigation.navigate('AddHabit')}>
        <Ionicons name="add" size={28} color={colors.onPrimary ?? '#fff'} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container:          { flex: 1, backgroundColor: colors.background },
  loading:            { color: colors.textMuted, textAlign: 'center', marginTop: 40 },
  empty:              { color: colors.textMuted, textAlign: 'center', marginTop: 20, paddingHorizontal: 20 },

  topBar:             { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  topBarLeft:         { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar:             { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primaryFixed, alignItems: 'center', justifyContent: 'center' },
  brand:              { color: colors.primary, fontSize: 20, fontWeight: '600' },
  settingsBtn:        { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },

  greetingBlock:      { paddingHorizontal: 20, marginBottom: 14 },
  greeting:           { color: colors.text, fontSize: 22, fontWeight: '700', letterSpacing: -0.3, marginBottom: 3 },
  phrase:             { color: colors.primary, fontSize: 12, fontStyle: 'italic' },

  progressCard:       { marginHorizontal: 20, marginBottom: 10, backgroundColor: colors.primaryFixed, borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progressLeft:       { flex: 1 },
  progressLbl:        { fontSize: 10, color: colors.primary, letterSpacing: 0.5, marginBottom: 4 },
  progressVal:        { fontSize: 32, fontWeight: '700', color: colors.primary, lineHeight: 36 },
  progressSub:        { fontSize: 11, color: colors.textMuted, marginTop: 4 },
  progressBarBg:      { height: 4, backgroundColor: colors.surfaceContainerHigh, borderRadius: 2, overflow: 'hidden', marginTop: 8, maxWidth: 140 },
  progressBarFill:    { height: '100%', backgroundColor: colors.primary, borderRadius: 2 },
  streakBadge:        { alignItems: 'center', backgroundColor: colors.surfaceContainerLowest, borderRadius: 16, padding: 12, minWidth: 64 },
  streakEmoji:        { fontSize: 22 },
  streakNum:          { fontSize: 22, fontWeight: '700', color: colors.primary },
  streakLbl:          { fontSize: 10, color: colors.textMuted },

  twoCol:             { flexDirection: 'row', gap: 10, marginHorizontal: 20, marginBottom: 10 },
  bookCard:           { flex: 1, backgroundColor: colors.surfaceContainer, borderRadius: 18, padding: 13 },
  cardLbl:            { fontSize: 10, color: colors.textMuted, marginBottom: 8, letterSpacing: 0.3 },
  bookRow:            { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  bookCover:          { width: 36, height: 52, borderRadius: 6, alignItems: 'flex-end', justifyContent: 'flex-end', padding: 3, flexShrink: 0 },
  bookCoverLetter:    { fontSize: 14, color: 'rgba(255,255,255,0.9)', fontWeight: '700' },
  bookTitle:          { fontSize: 11, fontWeight: '600', color: colors.text, lineHeight: 14, marginBottom: 3 },
  bookAuthor:         { fontSize: 10, color: colors.textMuted, marginBottom: 5 },
  bookProgBg:         { height: 3, backgroundColor: colors.surfaceContainerHigh, borderRadius: 2, overflow: 'hidden' },
  bookProgFill:       { height: '100%', backgroundColor: colors.primary, borderRadius: 2 },
  bookPct:            { fontSize: 10, color: colors.primary, marginTop: 2 },
  cardEmpty:          { fontSize: 12, color: colors.textMuted, marginTop: 4 },
  financeCard:        { flex: 1, backgroundColor: colors.surfaceContainer, borderRadius: 18, padding: 13 },
  financeBalance:     { fontSize: 20, fontWeight: '700', marginTop: 2, marginBottom: 2 },
  financeSub:         { fontSize: 10, color: colors.textMuted, marginBottom: 8 },
  financeRow:         { flexDirection: 'row', justifyContent: 'space-between' },
  financeItemLbl:     { fontSize: 9, color: colors.textMuted },
  financeItemVal:     { fontSize: 11, fontWeight: '600', marginTop: 1 },

  waterCard:          { marginHorizontal: 20, marginBottom: 14, backgroundColor: colors.surfaceContainer, borderRadius: 18, padding: 14 },
  waterTop:           { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  waterLbl:           { fontSize: 10, color: colors.textMuted, marginBottom: 3, letterSpacing: 0.3 },
  waterVal:           { fontSize: 20, fontWeight: '700', color: colors.text },
  waterSub:           { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  waterControls:      { flexDirection: 'row', gap: 8 },
  waterBtnMinus:      { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surfaceContainerHigh, alignItems: 'center', justifyContent: 'center' },
  waterBtnMinusText:  { fontSize: 22, color: colors.primary, lineHeight: 26, includeFontPadding: false },
  waterBtnPlus:       { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  waterBtnPlusText:   { fontSize: 22, color: colors.onPrimary, lineHeight: 26, includeFontPadding: false },
  linesRow:           { flexDirection: 'row', gap: 4, height: 24 },
  line:               { flex: 1, borderRadius: 99 },
  lineFilled:         { backgroundColor: colors.primary },
  lineEmpty:          { backgroundColor: colors.surfaceContainerHigh },

  weekHeader:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 12 },
  weekTitle:          { color: colors.text, fontSize: 16, fontWeight: '600' },
  verTodoBtn:         { flexDirection: 'row', alignItems: 'center', gap: 2 },
  verTodoText:        { color: colors.primary, fontSize: 13, fontWeight: '600' },
  weekRow:            { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 20 },
  dayCol:             { alignItems: 'center', gap: 6, minWidth: 36 },
  dayLetter:          { color: colors.textMuted, fontSize: 11, fontWeight: '500' },
  dayLetterActive:    { color: colors.primary, fontWeight: '700' },
  dayCircle:          { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dayCircleToday:     { borderWidth: 1, borderColor: colors.primary + '50' },
  dayCircleSelected:  { backgroundColor: colors.primary },
  dayNum:             { fontSize: 13, color: colors.text, fontWeight: '500' },
  dayNumToday:        { color: colors.primary, fontWeight: '700' },
  dayNumSelected:     { color: colors.onPrimary ?? '#fff', fontWeight: '700' },

  sectionHeader:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 10 },
  sectionTitle:       { color: colors.text, fontSize: 16, fontWeight: '600' },

  habitItem:          { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surfaceContainerLow, borderRadius: 20, padding: 14, marginHorizontal: 20, marginBottom: 10 },
  habitIconWrap:      { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  habitEmoji:         { fontSize: 20 },
  habitName:          { color: colors.text, fontSize: 15, fontWeight: '600' },
  habitSub:           { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  alarmRow:           { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  alarmText:          { color: colors.textMuted, fontSize: 11 },
  counterWrapper:     { flexDirection: 'row', gap: 6 },
  counterBtn:         { backgroundColor: colors.surfaceContainer, width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  moodWrapper:        { flexDirection: 'row', gap: 6 },

  quoteCard:          { marginHorizontal: 20, marginTop: 10, marginBottom: 16, backgroundColor: colors.surfaceContainerLow, borderRadius: 20, padding: 18 },
  quoteText:          { color: colors.textMuted, fontSize: 12, fontStyle: 'italic', lineHeight: 18, textAlign: 'center' },

  fab:                { position: 'absolute', right: 20, bottom: 28, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 6, zIndex: 10, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
});