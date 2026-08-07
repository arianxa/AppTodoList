import React, { useMemo, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Modal,Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useHabitsContext as useHabits } from '../context/HabitsContext';
import { useBooksContext } from '../context/BooksContext';
import { useSettings } from '../context/SettingsContext';
import { getText } from '../utils/i18n';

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
      dateKey: d.toISOString().split('T')[0],
      isToday: d.toDateString() === now.toDateString() 
    };
  });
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

export default function HabitsScreen() {
  const navigation = useNavigation();
  const { habits, loading, logHabit, deleteHabit, logs } = useHabits();
  const { books } = useBooksContext();
  const { settings } = useSettings();
  const t = (key) => getText(key, settings.language);

  const todayKey = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [selectedDate, setSelectedDate] = useState(todayKey);

  // Estado para el Modal de eliminación personalizado estilo Finanzas
  const [habitToDelete, setHabitToDelete] = useState(null);

  const readingNow = books.filter(b => b.status === 'leyendo');
  const weekDays = useMemo(() => getWeekDays(), []);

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

  const confirmDelete = (habit) => {
    setHabitToDelete(habit);
  };

  const handleConfirmDelete = async () => {
    if (habitToDelete) {
      await deleteHabit(habitToDelete.id);
      setHabitToDelete(null);
    }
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

  const ListHeader = () => (
    <View>
      <View style={s.topBar}>
        <Text style={s.title}>Hábitos</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={s.settingsBtn}>
          <Ionicons name="settings-outline" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <View style={s.streakCard}>
        <View>
          <Text style={s.streakLabel}>CONSISTENCIA</Text>
          <Text style={s.streakValue}>Racha de {streak} día{streak === 1 ? '' : 's'}</Text>
        </View>
<View style={s.streakIconWrap}>
  <Image
    source={require('../../assets/luzara-logo.png')}
    style={s.streakLogo}
    resizeMode="contain"
  />
</View>
      </View>

      <View style={s.weekHeader}>
        <Text style={s.weekTitle}>{t('thisWeek')}</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Week')} style={s.verTodoBtn}>
          <Text style={s.verTodoText}>{t('viewAll')}</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.primary} />
        </TouchableOpacity>
      </View>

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

      <View style={s.sectionHeader}>
        <Text style={s.sectionTitle}>
          {selectedDate === todayKey ? t('habitsToday') : t('habitsThisDay')}
        </Text>
        {readingNow.length > 0 && (
          <Text style={s.readingNote} numberOfLines={1}>📚 {readingNow[0].title}</Text>
        )}
      </View>
    </View>
  );


  return (
    <SafeAreaView style={s.container} edges={['top', 'left', 'right']}>
      <FlatList
        data={habits}
        keyExtractor={item => item.id}
        ListHeaderComponent={<ListHeader />}
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          habits.length === 0 ? <Text style={s.empty}>No tienes hábitos todavía.</Text> : null
        }
        renderItem={({ item }) => {
          const value = getValueForSelectedDate(item.id);
          const isDone = isHabitDone(item, value);
          const step = item.unit?.toLowerCase().includes('ml') || item.unit?.toLowerCase().includes('l') ? 250 : 1;

          const handleLog = (val) => {
            logHabit(item.id, val, selectedDate);
          };

          const handleSubHabitToggle = (subHabitId) => {
            const currentSubLogs = typeof value === 'object' && value !== null ? value : {};
            const updatedSubLogs = {
              ...currentSubLogs,
              [subHabitId]: !currentSubLogs[subHabitId],
            };
            logHabit(item.id, updatedSubLogs, selectedDate);
          };

          const hasSubHabits = Array.isArray(item.subHabits) && item.subHabits.length > 0;
          const subLogs = typeof value === 'object' && value !== null ? value : {};
          const areAllSubHabitsDone = hasSubHabits && item.subHabits.every(sub => !!subLogs[sub.id]);

          const handleToggleAllSubHabits = () => {
            const newStatus = !areAllSubHabitsDone;
            const updatedSubLogs = {};
            item.subHabits.forEach(sub => {
              updatedSubLogs[sub.id] = newStatus;
            });
            logHabit(item.id, updatedSubLogs, selectedDate);
          };

          return (
            <TouchableOpacity
              style={s.habitCard}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('AddHabit', { habit: item })}
              onLongPress={() => confirmDelete(item)}
            >
              <View style={s.habitMainRow}>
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
                    <Text style={s.habitItemSub}>
                      {hasSubHabits 
                        ? `${Object.values(subLogs).filter(Boolean).length}/${item.subHabits.length} completados`
                        : 'Hábito diario'
                      }
                    </Text>
                  )}

                  {!!item.reminder && (
                    <View style={s.alarmRow}>
                      <Ionicons name="alarm-outline" size={13} color={colors.textMuted} />
                      <Text style={s.alarmText}>{item.reminder}</Text>
                    </View>
                  )}
                </View>

                {item.type === 'boolean' && !hasSubHabits && (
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

                {item.type === 'boolean' && hasSubHabits && (
                  <TouchableOpacity 
                    onPress={handleToggleAllSubHabits} 
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name={areAllSubHabitsDone ? 'checkmark-circle' : 'ellipse-outline'}
                      size={28}
                      color={areAllSubHabitsDone ? '#5DCAA5' : colors.textMuted}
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
              </View>

              {hasSubHabits && (
                <View style={s.subHabitsContainer}>
                  {item.subHabits.map((sub) => {
                    const isSubDone = !!subLogs[sub.id];

                    return (
                      <TouchableOpacity
                        key={sub.id}
                        style={s.subHabitRow}
                        activeOpacity={0.7}
                        onPress={() => handleSubHabitToggle(sub.id)}
                      >
                        <Text style={[s.subHabitText, isSubDone && s.subHabitTextDone]}>
                          {sub.name}
                        </Text>
                        <Ionicons
                          name={isSubDone ? 'checkbox' : 'square-outline'}
                          size={20}
                          color={isSubDone ? colors.primary : colors.textMuted}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {!!item.note && (
                <View style={s.noteContainer}>
                  <Ionicons name="document-text-outline" size={13} color={colors.textMuted} />
                  <Text style={s.noteText}>{item.note}</Text>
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

      {/* Modal de confirmación personalizado estilo Finanzas */}
      <Modal
        visible={!!habitToDelete}
        transparent
        animationType="fade"
        onRequestClose={() => setHabitToDelete(null)}
      >
        <View style={s.modalOverlay}>
          <View style={s.customAlertCard}>
            <Text style={s.customAlertTitle}>
              Eliminar hábito {habitToDelete?.emoji ? habitToDelete.emoji : ''}
            </Text>
            
            <Text style={s.customAlertMessage}>
              ¿Quieres eliminar este hábito? "{habitToDelete?.name}"
            </Text>

            <View style={s.customAlertButtonsRow}>
              <TouchableOpacity
                style={s.cancelBtnModal}
                onPress={() => setHabitToDelete(null)}
                activeOpacity={0.8}
              >
                <Text style={s.cancelBtnModalText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={s.deleteBtnModal}
                onPress={handleConfirmDelete}
                activeOpacity={0.8}
              >
                <Ionicons name="trash-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={s.deleteBtnModalText}>Eliminar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  streakLogo: {
  width: 40,
  height: 40,
},
  container:         { flex: 1, backgroundColor: colors.background },
  loading:           { color: colors.textMuted, textAlign: 'center', marginTop: 40 },
  empty:             { color: colors.textMuted, textAlign: 'center', marginTop: 40 },

  topBar:            { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12 },
  title:             { color: colors.text, fontSize: 26, fontWeight: '700', letterSpacing: -0.5 },
  settingsBtn:       { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },

  streakCard:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 18, marginBottom: 12, backgroundColor: colors.surfaceContainerLow, borderRadius: 16, padding: 14 },
  streakLabel:       { fontSize: 11, color: colors.textMuted, letterSpacing: 0.5, marginBottom: 6 },
  streakValue:       { fontSize: 19, fontWeight: '700', color: colors.text },
  streakIconWrap:    { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryFixed, alignItems: 'center', justifyContent: 'center' },

  weekHeader:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, marginBottom: 10 },
  weekTitle:         { color: colors.text, fontSize: 17, fontWeight: '600' },
  verTodoBtn:        { flexDirection: 'row', alignItems: 'center', gap: 2 },
  verTodoText:       { color: colors.primary, fontSize: 13, fontWeight: '600' },

  weekRow:           { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 18, marginBottom: 14 },
  dayCol:            { alignItems: 'center', gap: 6, minWidth: 36 },
  dayLetter:         { color: colors.textMuted, fontSize: 11, fontWeight: '500' },
  dayLetterActive:   { color: colors.primary, fontWeight: '700' },
  
  dayCircle:         { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' },
  dayCircleToday:    { borderWidth: 1, borderColor: colors.primary + '50' },
  dayCircleSelected: { backgroundColor: colors.primary },
  
  dayNum:            { fontSize: 13, color: colors.text, fontWeight: '500' },
  dayNumToday:       { color: colors.primary, fontWeight: '700' },
  dayNumSelected:    { color: colors.onPrimary ?? '#fff', fontWeight: '700' },

  sectionHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, marginBottom: 10 },
  sectionTitle:      { color: colors.text, fontSize: 17, fontWeight: '600' },
  readingNote:       { color: colors.textMuted, fontSize: 11, maxWidth: 140 },

  habitCard:         { backgroundColor: colors.surfaceContainerLow, borderRadius: 16, padding: 10, marginHorizontal: 18, marginBottom: 8 },
  habitMainRow:      { flexDirection: 'row', alignItems: 'center', gap: 10 },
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

  subHabitsContainer: { marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.surfaceContainer },
  subHabitRow:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4, paddingHorizontal: 6 },
  subHabitText:      { color: colors.text, fontSize: 13 },
  subHabitTextDone:  { textDecorationLine: 'line-through', color: colors.textMuted },

  noteContainer:     { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: colors.surfaceContainer },
  noteText:          { color: colors.textMuted, fontSize: 12, fontStyle: 'italic', flex: 1 },

  statCardFull:      { backgroundColor: colors.surfaceContainer, borderRadius: 20, padding: 16, gap: 6, marginHorizontal: 20, marginTop: 14, marginBottom: 16 },
  statLabel:         { color: colors.textMuted, fontSize: 12 },
  statValue:         { color: colors.text, fontSize: 18, fontWeight: '700' },

  fab: {
    position: 'absolute', right: 20, bottom: 28,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
    elevation: 6, zIndex: 10,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
  },

  /* Estilos del Modal de Confirmación tipo Finanzas */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  customAlertCard: {
    width: '100%',
    backgroundColor: '#F5ECE5',
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  customAlertTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2B2623',
    textAlign: 'center',
    marginBottom: 12,
  },
  customAlertMessage: {
    fontSize: 15,
    color: '#5C554E',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  customAlertButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  cancelBtnModal: {
    flex: 1,
    backgroundColor: '#EAE1D9',
    paddingVertical: 14,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnModalText: {
    color: '#3A332C',
    fontSize: 15,
    fontWeight: '600',
  },
  deleteBtnModal: {
    flex: 1,
    backgroundColor: '#C5221F',
    paddingVertical: 14,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnModalText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});