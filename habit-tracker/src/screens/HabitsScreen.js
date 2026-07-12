import React, { useMemo, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useHabitsContext as useHabits } from '../context/HabitsContext';
import { useBooksContext } from '../context/BooksContext';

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

function getWeekDays() {
  const labels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const now = new Date();
  const mondayOffset = (now.getDay() + 6) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - mondayOffset);
  return labels.map((label, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return { 
      key: `${label}-${i}`, 
      label, 
      day: d.getDate(), 
      dateKey: d.toISOString().split('T')[0], // Clave única 'YYYY-MM-DD' para los logs
      isToday: d.toDateString() === now.toDateString() 
    };
  });
}

// ── Progreso / racha ───────────────────────────────────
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
  if (calcDayPercent(habits, logs, todayKey) < 100) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (true) {
    const key = cursor.toISOString().split('T')[0];
    if (calcDayPercent(habits, logs, key) === 100) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function isHabitDone(habit, value) {
  if (habit.type === 'counter') return (value || 0) >= (habit.goal || 1);
  if (habit.type === 'mood') return !!value;
  return value === true;
}

export default function HomeScreen() {
  const navigation = useNavigation();
  const { habits, loading, logHabit, deleteHabit, logs } = useHabits();
  const { books } = useBooksContext();

  // 1. Estado para controlar qué día del mini calendario está seleccionado (Por defecto HOY)
  const todayKey = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const readingNow = books.filter(b => b.status === 'leyendo');
  const weekDays = useMemo(() => getWeekDays(), []);
  const phrase = useMemo(() => PHRASES[Math.floor(Math.random() * PHRASES.length)], []);

  // Función para obtener el valor del hábito en la fecha seleccionada
  const getValueForSelectedDate = (habitId) => {
    return logs?.[selectedDate]?.[habitId] ?? null;
  };

  const calcPercent = () => {
    if (!habits.length) return 0;
    let done = 0;
    habits.forEach(h => {
      const v = getValueForSelectedDate(h.id);
      if (h.type === 'boolean' && v === true) done++;
      else if (h.type === 'counter' && (v || 0) >= (h.goal || 1)) done++;
      else if (h.type === 'mood' && v) done++;
    });
    return Math.round((done / habits.length) * 100);
  };

  if (loading) {
    return (
      <SafeAreaView style={s.container}>
        <Text style={s.loading}>Cargando...</Text>
      </SafeAreaView>
    );
  }

  const percent = calcPercent();
  const streak = calcStreak(habits, logs);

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

  const ListHeader = () => (
    <View>
      {/* Top bar */}
      <View style={s.topBar}>
        <View style={s.topBarLeft}>
          <View style={s.avatar}>
            <Ionicons name="leaf-outline" size={20} color={colors.primary} />
          </View>
          <Text style={s.brand}>Sentir</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={s.settingsBtn}>
          <Ionicons name="settings-outline" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Saludo */}
      <View style={s.greetingBlock}>
        <Text style={s.greeting}>{getGreeting()}, {USER_NAME}</Text>
        <Text style={s.phrase}>"{phrase}"</Text>
      </View>

      {/* Racha */}
      <View style={s.streakCard}>
        <View>
          <Text style={s.streakLabel}>CONSISTENCIA</Text>
          <Text style={s.streakValue}>Racha de {streak} día{streak === 1 ? '' : 's'}</Text>
        </View>
        <View style={s.streakIconWrap}>
          <Ionicons name="leaf" size={22} color={colors.primary} />
        </View>
      </View>

      {/* Esta semana con "Ver todo" */}
      <View style={s.weekHeader}>
        <Text style={s.weekTitle}>Esta semana</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Week')} style={s.verTodoBtn}>
          <Text style={s.verTodoText}>Ver todo</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Mini Calendario Interactivo */}
      <View style={s.weekRow}>
        {weekDays.map(d => {
          const isSelected = d.dateKey === selectedDate;
          return (
            <TouchableOpacity 
              key={d.key} 
              style={s.dayCol}
              activeOpacity={0.7}
              onPress={() => setSelectedDate(d.dateKey)}
            >
              <Text style={[s.dayLetter, isSelected && s.dayLetterActive]}>{d.label}</Text>
              <View style={[
                s.dayCircle, 
                d.isToday && s.dayCircleToday,
                isSelected && s.dayCircleSelected
              ]}>
                <Text style={[
                  s.dayNum, 
                  d.isToday && s.dayNumToday,
                  isSelected && s.dayNumSelected
                ]}>{d.day}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Título dinámico según el día seleccionado */}
      <View style={s.sectionHeader}>
        <Text style={s.sectionTitle}>
          {selectedDate === todayKey ? 'Hábitos de hoy' : 'Hábitos de este día'}
        </Text>
        {readingNow.length > 0 && (
          <Text style={s.readingNote} numberOfLines={1}>📚 {readingNow[0].title}</Text>
        )}
      </View>
    </View>
  );

  const ListFooter = () => (
    <View>
      <View style={s.statsRow}>
        <View style={s.statCard}>
          <Ionicons name="trending-up-outline" size={18} color={colors.primary} />
          <Text style={s.statLabel}>Progreso seleccionado</Text>
          <Text style={s.statValue}>{percent}%</Text>
        </View>
        <View style={s.statCard}>
          <Ionicons name="moon-outline" size={18} color={colors.primary} />
          <Text style={s.statLabel}>Calidad de Sueño</Text>
          <Text style={s.statValue}>—</Text>
        </View>
      </View>

      <View style={s.quoteCard}>
        <Text style={s.quoteText}>"{phrase}"</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={s.container} edges={['top', 'left', 'right']}>
      <FlatList
        data={habits}
        keyExtractor={item => item.id}
        ListHeaderComponent={<ListHeader />}
        ListFooterComponent={<ListFooter />}
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          habits.length === 0 ? <Text style={s.empty}>No tienes hábitos todavía.</Text> : null
        }
        renderItem={({ item }) => {
          const value = getValueForSelectedDate(item.id);
          const isDone = isHabitDone(item, value);
          const step = item.unit?.toLowerCase().includes('ml') || item.unit?.toLowerCase().includes('l') ? 250 : 1;

          // Sobrescribimos logHabit para que guarde los datos en la fecha correspondiente (selectedDate)
          const handleLog = (val) => {
            logHabit(item.id, val, selectedDate);
          };

          return (
            <TouchableOpacity
              style={s.habitItem}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('AddHabit', { habit: item })}
              onLongPress={() => confirmDelete(item)}
            >
              <View style={[s.habitIconWrap, { backgroundColor: `${item.color}26` }]}>
                <Text style={s.habitIconEmoji}>{item.emoji}</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={s.habitItemName}>{item.name}</Text>
                
                {item.type === 'counter' && (
                  <Text style={s.habitItemSub}>
                    {value || 0} / {item.goal} {item.unit}
                  </Text>
                )}
                {item.type === 'mood' && (
                  <Text style={s.habitItemSub}>
                    {value ? `Ánimo: ${value}` : 'Registro de estado de ánimo'}
                  </Text>
                )}
                {item.type === 'boolean' && (
                  <Text style={s.habitItemSub}>Hábito diario</Text>
                )}

                {!!item.reminder && (
                  <View style={s.alarmRow}>
                    <Ionicons name="alarm-outline" size={13} color={colors.textMuted} />
                    <Text style={s.alarmText}>{item.reminder}</Text>
                  </View>
                )}
              </View>

              {/* CONTROLES INTEGRADOS */}
              {item.type === 'boolean' && (
                <TouchableOpacity 
                  onPress={() => handleLog(!value)} 
                  activeOpacity={0.7}
                >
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
                    onPress={() => {
                      const cur = value || 0;
                      if (cur > 0) handleLog(cur - step);
                    }} 
                    activeOpacity={0.7}
                  >
                    <Ionicons name="remove" size={14} color={colors.text} />
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[s.counterBtn, { backgroundColor: colors.primary + '15' }]} 
                    onPress={() => handleLog((value || 0) + step)} 
                    activeOpacity={0.7}
                  >
                    <Ionicons name="add" size={14} color={colors.primary} />
                  </TouchableOpacity>
                </View>
              )}

              {item.type === 'mood' && (
                <View style={s.moodWrapper}>
                  {['😞','😐','🙂','😄'].map((m) => (
                    <TouchableOpacity 
                      key={m} 
                      onPress={() => handleLog(value === m ? null : m)} 
                      activeOpacity={0.7}
                    >
                      <Text style={[s.moodEmoji, { opacity: value === m ? 1 : 0.3 }]}>{m}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </TouchableOpacity>
          );
        }}
      />

      <TouchableOpacity
        style={s.fab}
        activeOpacity={0.85}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        onPress={() => navigation.navigate('AddHabit')}
      >
        <Ionicons name="add" size={28} color={colors.onPrimary ?? '#fff'} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container:         { flex: 1, backgroundColor: colors.background },
  loading:           { color: colors.textMuted, textAlign: 'center', marginTop: 40 },
  empty:             { color: colors.textMuted, textAlign: 'center', marginTop: 40 },

  topBar:            { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  topBarLeft:        { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar:            { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primaryFixed, alignItems: 'center', justifyContent: 'center' },
  brand:             { color: colors.primary, fontSize: 20, fontWeight: '600' },
  settingsBtn:       { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },

  greetingBlock:     { paddingHorizontal: 20, marginBottom: 16 },
  greeting:          { color: colors.text, fontSize: 24, fontWeight: '700', letterSpacing: -0.3, marginBottom: 4 },
  phrase:            { color: colors.primary, fontSize: 13, fontStyle: 'italic', lineHeight: 18 },

  streakCard:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 20, marginBottom: 20, backgroundColor: colors.surfaceContainerLow, borderRadius: 20, padding: 18 },
  streakLabel:       { fontSize: 11, color: colors.textMuted, letterSpacing: 0.5, marginBottom: 6 },
  streakValue:       { fontSize: 19, fontWeight: '700', color: colors.text },
  streakIconWrap:    { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryFixed, alignItems: 'center', justifyContent: 'center' },

  /* CABECERA CON VER TODO */
  weekHeader:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 14 },
  weekTitle:         { color: colors.text, fontSize: 17, fontWeight: '600' },
  verTodoBtn:        { flexDirection: 'row', alignItems: 'center', gap: 2 },
  verTodoText:       { color: colors.primary, fontSize: 13, fontWeight: '600' },

  /* MINI CALENDARIO INTERACTIVO */
  weekRow:           { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 24 },
  dayCol:            { alignItems: 'center', gap: 6, minWidth: 36 },
  dayLetter:         { color: colors.textMuted, fontSize: 11, fontWeight: '500' },
  dayLetterActive:   { color: colors.primary, fontWeight: '700' },
  
  dayCircle:         { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' },
  dayCircleToday:    { borderWidth: 1, borderColor: colors.primary + '50' }, // Aro sutil para el día de hoy
  dayCircleSelected: { backgroundColor: colors.primary }, // Relleno completo si está seleccionado
  
  dayNum:            { fontSize: 13, color: colors.text, fontWeight: '500' },
  dayNumToday:       { color: colors.primary, fontWeight: '700' },
  dayNumSelected:    { color: colors.onPrimary ?? '#fff', fontWeight: '700' },

  sectionHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 14 },
  sectionTitle:      { color: colors.text, fontSize: 17, fontWeight: '600' },
  readingNote:       { color: colors.textMuted, fontSize: 11, maxWidth: 140 },

  habitItem:         { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surfaceContainerLow, borderRadius: 20, padding: 14, marginHorizontal: 20, marginBottom: 10 },
  habitIconWrap:     { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  habitIconEmoji:    { fontSize: 20 },
  habitItemName:     { color: colors.text, fontSize: 15, fontWeight: '600' },
  habitItemSub:      { color: colors.textMuted, fontSize: 12, marginTop: 2, fontWeight: '500' },
  alarmRow:          { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  alarmText:         { color: colors.textMuted, fontSize: 12 },

  counterWrapper:    { flexDirection: 'row', gap: 6, alignItems: 'center' },
  counterBtn:        { backgroundColor: colors.surfaceContainer, width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  moodWrapper:       { flexDirection: 'row', gap: 6 },
  moodEmoji:         { fontSize: 18 },

  statsRow:          { flexDirection: 'row', gap: 10, marginHorizontal: 20, marginTop: 14, marginBottom: 16 },
  statCard:          { flex: 1, backgroundColor: colors.surfaceContainer, borderRadius: 20, padding: 16, gap: 6 },
  statLabel:         { color: colors.textMuted, fontSize: 12 },
  statValue:         { color: colors.text, fontSize: 18, fontWeight: '700' },

  quoteCard:         { marginHorizontal: 20, marginBottom: 16, backgroundColor: colors.surfaceContainerLow, borderRadius: 20, padding: 20 },
  quoteText:         { color: colors.textMuted, fontSize: 13, fontStyle: 'italic', lineHeight: 20, textAlign: 'center' },

  fab: {
    position: 'absolute', right: 20, bottom: 28,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
    elevation: 6, zIndex: 10,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
  },
});