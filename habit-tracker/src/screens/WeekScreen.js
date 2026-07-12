import React, { useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Dimensions
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useHabitsContext as useHabits } from '../context/HabitsContext';
import { colors } from '../theme/colors';

const fmt = (d) => d.toISOString().split('T')[0];

const getWeekDays = (referenceDate) => {
  const d = new Date(referenceDate);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diff);
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    return date;
  });
};

const getMonthDays = (year, month) => {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startOffset = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
  const days = [];
  for (let i = 0; i < startOffset; i++) days.push(null);
  for (let i = 1; i <= lastDay.getDate(); i++) days.push(new Date(year, month, i));
  return days;
};

const DAY_NAMES_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const DAY_NAMES_FULL  = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const MONTH_NAMES     = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

const calcDayPercent = (habits, logs, dateKey) => {
  if (!habits.length) return 0;
  const dayLog = logs[dateKey] ?? {};
  let done = 0;
  habits.forEach((h) => {
    const v = dayLog[h.id];
    if (h.type === 'boolean' && v === true) done++;
    else if (h.type === 'counter' && (v || 0) >= (h.goal || 1)) done++;
    else if (h.type === 'mood' && v) done++;
  });
  return Math.round((done / habits.length) * 100);
};

function HabitRowInteractive({ habit, dayLog, onToggle, onIncrement, onDecrement }) {
  const v = dayLog[habit.id];
  const isDone =
    habit.type === 'boolean' ? v === true
    : habit.type === 'counter' ? (v || 0) >= (habit.goal || 1)
    : !!v;

  return (
    <View style={s.habitRow}>
      <View style={[s.habitIcon, { backgroundColor: `${habit.color}26` }]}>
        <Text style={{ fontSize: 16 }}>{habit.emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.habitName}>{habit.name}</Text>
        {habit.type === 'counter' && (
          <Text style={s.habitSub}>{v || 0} / {habit.goal} {habit.unit}</Text>
        )}
        {habit.type === 'mood' && v && <Text style={s.habitSub}>Ánimo: {v}</Text>}
      </View>

      {habit.type === 'boolean' && (
        <TouchableOpacity onPress={onToggle} activeOpacity={0.7}>
          <Ionicons
            name={isDone ? 'checkmark-circle' : 'ellipse-outline'}
            size={28}
            color={isDone ? '#5DCAA5' : colors.textMuted}
          />
        </TouchableOpacity>
      )}

      {habit.type === 'counter' && (
        <View style={s.counterWrapper}>
          <TouchableOpacity style={s.counterBtn} onPress={onDecrement} activeOpacity={0.7}>
            <Ionicons name="remove" size={14} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity style={[s.counterBtn, { backgroundColor: colors.purple + '15' }]} onPress={onIncrement} activeOpacity={0.7}>
            <Ionicons name="add" size={14} color={colors.purple} />
          </TouchableOpacity>
        </View>
      )}

      {habit.type === 'mood' && (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {['😞','😐','🙂','😄'].map((m) => (
            <TouchableOpacity key={m} onPress={() => onToggle(m)} activeOpacity={0.7}>
              <Text style={{ fontSize: 18, opacity: v === m ? 1 : 0.3 }}>{m}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

export default function WeekScreen() {
  const navigation = useNavigation();
  const { habits, logs, logHabitForDate } = useHabits();
  const today = new Date();

  const [view, setView] = useState('week'); 
  const [selectedDate, setSelectedDate] = useState(today);
  const [weekRef, setWeekRef] = useState(today);
  const [monthRef, setMonthRef] = useState({ year: today.getFullYear(), month: today.getMonth() });

  const weekDays  = getWeekDays(weekRef);
  const monthDays = getMonthDays(monthRef.year, monthRef.month);

  const selectedKey = fmt(selectedDate);
  const dayLog = logs[selectedKey] ?? {};

  const handleDaySelect = (date) => {
    setSelectedDate(date);
    setWeekRef(date); 
  };

  // ── CABECERA DE LA LISTA (Header Fijo con el scroll nativo)
  const renderHeader = () => {
    const prevWeek = () => { const d = new Date(weekRef); d.setDate(d.getDate() - 7); setWeekRef(d); };
    const nextWeek = () => { const d = new Date(weekRef); d.setDate(d.getDate() + 7); setWeekRef(d); };
    
    const { year, month } = monthRef;
    const prevMonth = () => setMonthRef(month === 0 ? { year: year - 1, month: 11 } : { year, month: month - 1 });
    const nextMonth = () => setMonthRef(month === 11 ? { year: year + 1, month: 0 } : { year, month: month + 1 });

    const totalDaysSoFar = monthDays.filter(d => d && fmt(d) <= fmt(today)).length;
    const daysCompleted = monthDays.filter(d => d && calcDayPercent(habits, logs, fmt(d)) === 100).length;
    const avgPct = totalDaysSoFar > 0
      ? Math.round(monthDays.filter(d => d).reduce((acc, d) => acc + calcDayPercent(habits, logs, fmt(d)), 0) / totalDaysSoFar)
      : 0;

    return (
      <View style={s.headerInner}>
        <View style={s.headerTopRow}>
          <Text style={s.title}>Calendario</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={s.settingsBtn} activeOpacity={0.7}>
            <Ionicons name="settings-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={s.viewSelector}>
          {[{ id: 'day', label: 'Día' }, { id: 'week', label: 'Semana' }, { id: 'month', label: 'Mes' }].map((v) => (
            <TouchableOpacity key={v.id} style={[s.viewBtn, view === v.id && s.viewBtnActive]} onPress={() => setView(v.id)} activeOpacity={0.9}>
              <Text style={[s.viewBtnText, view === v.id && s.viewBtnTextActive]}>{v.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* CONTENIDO CONDICIONAL DE CONTROLES (SEMANA / MES / DÍA) */}
        {view === 'week' && (
          <View>
            <View style={s.navRow}>
              <TouchableOpacity onPress={prevWeek} style={s.navBtn}><Ionicons name="chevron-back" size={16} color={colors.text} /></TouchableOpacity>
              <Text style={s.navTitle}>{weekDays[0].getDate()} — {weekDays[6].getDate()} {MONTH_NAMES[weekDays[6].getMonth()]}</Text>
              <TouchableOpacity onPress={nextWeek} style={s.navBtn}><Ionicons name="chevron-forward" size={16} color={colors.text} /></TouchableOpacity>
            </View>
            <View style={s.daysRow}>
              {weekDays.map((date, i) => {
                const key = fmt(date);
                const isToday = key === fmt(today);
                const isSel = key === selectedKey;
                const pct = calcDayPercent(habits, logs, key);
                return (
                  <TouchableOpacity key={key} style={[s.dayPill, isSel && s.dayPillActive]} onPress={() => handleDaySelect(date)} activeOpacity={0.8}>
                    <Text style={[s.dayName, isSel && s.dayTextActive]}>{DAY_NAMES_SHORT[i]}</Text>
                    <Text style={[s.dayNum, isSel && s.dayTextActive, isToday && !isSel && { color: colors.purple, fontWeight: '700' }]}>{date.getDate()}</Text>
                    <View style={[s.dayDot, { backgroundColor: pct > 0 ? (pct === 100 ? '#5DCAA5' : colors.purple) : 'transparent' }]} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {view === 'month' && (
          <View>
            <View style={s.navRow}>
              <TouchableOpacity onPress={prevMonth} style={s.navBtn}><Ionicons name="chevron-back" size={16} color={colors.text} /></TouchableOpacity>
              <Text style={s.navTitle}>{MONTH_NAMES[month]} {year}</Text>
              <TouchableOpacity onPress={nextMonth} style={s.navBtn}><Ionicons name="chevron-forward" size={16} color={colors.text} /></TouchableOpacity>
            </View>
            <View style={s.summaryRow}>
              <View style={s.summaryCard}><Text style={s.summaryVal}>{daysCompleted}</Text><Text style={s.summaryLbl}>días perfectos</Text></View>
              <View style={s.summaryCard}><Text style={s.summaryVal}>{avgPct}%</Text><Text style={s.summaryLbl}>media del mes</Text></View>
            </View>
            <View style={s.calHeader}>
              {DAY_NAMES_SHORT.map(d => <Text key={d} style={s.calHeaderText}>{d}</Text>)}
            </View>
            <View style={s.calGrid}>
              {monthDays.map((date, i) => {
                if (!date) return <View key={`empty-${i}`} style={s.calCell} />;
                const key = fmt(date);
                const isToday = key === fmt(today);
                const isFuture = date > today;
                const pct = calcDayPercent(habits, logs, key);
                const dotColor = isFuture ? 'transparent' : pct === 100 ? '#5DCAA5' : pct > 0 ? colors.purple : '#E8677A';
                return (
                  <TouchableOpacity key={key} style={[s.calCell, isToday && s.calCellToday]} onPress={() => { handleDaySelect(date); setView('day'); }} activeOpacity={0.7}>
                    <Text style={[s.calNum, isToday && s.calNumToday, isFuture && { color: colors.textMuted }]}>{date.getDate()}</Text>
                    <View style={[s.calDot, { backgroundColor: dotColor }]} />
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={s.legend}>
              <View style={s.legendItem}><View style={[s.legendDot, { backgroundColor: '#5DCAA5' }]} /><Text style={s.legendText}>100%</Text></View>
              <View style={s.legendItem}><View style={[s.legendDot, { backgroundColor: colors.purple }]} /><Text style={s.legendText}>Parcial</Text></View>
              <View style={s.legendItem}><View style={[s.legendDot, { backgroundColor: '#E8677A' }]} /><Text style={s.legendText}>Incompleto</Text></View>
            </View>
          </View>
        )}

        {view === 'day' && (
          <View>
            <View style={s.navRow}>
              <TouchableOpacity onPress={() => { const d = new Date(selectedDate); d.setDate(d.getDate() - 1); handleDaySelect(d); }} style={s.navBtn}><Ionicons name="chevron-back" size={16} color={colors.text} /></TouchableOpacity>
              <View style={{ alignItems: 'center' }}>
                <Text style={s.navTitle}>{selectedDate.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
                {selectedKey === fmt(today) && <Text style={{ fontSize: 11, color: colors.purple, fontWeight: '600', marginTop: 2 }}>Hoy</Text>}
              </View>
              <TouchableOpacity onPress={() => { const d = new Date(selectedDate); d.setDate(d.getDate() + 1); handleDaySelect(d); }} style={s.navBtn}><Ionicons name="chevron-forward" size={16} color={colors.text} /></TouchableOpacity>
            </View>
          </View>
        )}

        {/* Sección de progreso de hábitos (Solo visible en Vista Día y Semana) */}
        {view !== 'month' && (
          <View style={s.progSection}>
            <Text style={s.progLabel}>Hábitos de este día · {calcDayPercent(habits, logs, selectedKey)}%</Text>
            <View style={s.progBarBg}>
              <View style={[s.progBarFill, { width: `${calcDayPercent(habits, logs, selectedKey)}%` }]} />
            </View>
          </View>
        )}
      </View>
    );
  };

  // Si estamos en vista 'month', no renderizamos hábitos debajo en forma de lista
  const currentListData = view === 'month' ? [] : habits;

  return (
    <View style={s.container}>
      <FlatList
        data={currentListData}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader()}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.listContent}
        ListEmptyComponent={
          view !== 'month' && habits.length === 0 ? (
            <Text style={s.empty}>No tienes hábitos todavía.</Text>
          ) : null
        }
        renderItem={({ item }) => (
          <HabitRowInteractive
            habit={item}
            dayLog={dayLog}
            onToggle={(moodVal) =>
              item.type === 'mood'
                ? logHabitForDate(item.id, moodVal, selectedKey)
                : logHabitForDate(item.id, !dayLog[item.id], selectedKey)
            }
            onIncrement={() => logHabitForDate(item.id, (dayLog[item.id] || 0) + 1, selectedKey)}
            onDecrement={() => {
              const cur = dayLog[item.id] || 0;
              if (cur > 0) logHabitForDate(item.id, cur - 1, selectedKey);
            }}
          />
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container:         { flex: 1, backgroundColor: colors.background },
  listContent:       { paddingTop: 60, paddingBottom: 100 }, 
  headerInner:       { width: '100%' },

  header:            { paddingHorizontal: 20, marginBottom: 16 },
  headerTopRow:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 16 },
  title:             { color: colors.text, fontSize: 26, fontWeight: '700', letterSpacing: -0.5 },
  settingsBtn:       { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },

  viewSelector:      { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 14, padding: 4, marginHorizontal: 20, marginBottom: 10 },
  viewBtn:           { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 10 },
  viewBtnActive:     { backgroundColor: colors.purple },
  viewBtnText:       { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  viewBtnTextActive:{ color: '#fff', fontWeight: '700' },

  navRow:            { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 8 },
  navBtn:            { padding: 8, backgroundColor: colors.card, borderRadius: 10 },
  navTitle:          { color: colors.text, fontSize: 15, fontWeight: '600' },

  daysRow:           { flexDirection: 'row', paddingHorizontal: 20, gap: 6, marginBottom: 16, marginTop: 4 },
  dayPill:           { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 14, backgroundColor: colors.card },
  dayPillActive:     { backgroundColor: colors.purple },
  dayName:           { fontSize: 11, color: colors.textMuted, fontWeight: '500' },
  dayNum:            { fontSize: 15, fontWeight: '600', color: colors.text },
  dayTextActive:     { color: '#fff' },
  dayDot:            { width: 4, height: 4, borderRadius: 2, marginTop: 2 },

  progSection:       { paddingHorizontal: 20, marginBottom: 16, marginTop: 8 },
  progLabel:         { color: colors.textMuted, fontSize: 12, marginBottom: 8, fontWeight: '500' },
  progBarBg:         { height: 6, backgroundColor: colors.card, borderRadius: 3, overflow: 'hidden' },
  progBarFill:       { height: '100%', backgroundColor: colors.purple, borderRadius: 3 },

  habitRow:          { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 20, marginBottom: 10, backgroundColor: colors.card, padding: 14, borderRadius: 18 },
  habitIcon:         { width: 40, height: 40, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  habitName:         { color: colors.text, fontSize: 15, fontWeight: '600' },
  habitSub:          { color: colors.textMuted, fontSize: 12, marginTop: 2, fontWeight: '500' },

  counterWrapper:    { flexDirection: 'row', gap: 6, alignItems: 'center' },
  counterBtn:        { backgroundColor: colors.background, width: 30, height: 30, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },

  empty:             { color: colors.textMuted, textAlign: 'center', marginTop: 30 },
  summaryRow:        { flexDirection: 'row', gap: 12, marginHorizontal: 20, marginBottom: 16 },
  summaryCard:       { flex: 1, backgroundColor: colors.card, borderRadius: 16, padding: 16, alignItems: 'center' },
  summaryVal:        { color: colors.text, fontSize: 24, fontWeight: 'bold' },
  summaryLbl:        { color: colors.textMuted, fontSize: 12, marginTop: 2 },

  calHeader:         { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 8 },
  calHeaderText:     { flex: 1, textAlign: 'center', color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  calGrid:           { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20 },
  calCell:           { width: '14.28%', alignItems: 'center', paddingVertical: 8, gap: 4 },
  calCellToday:      { backgroundColor: colors.card, borderRadius: 12 },
  calNum:            { fontSize: 13, color: colors.text, fontWeight: '600' },
  calNumToday:       { color: colors.purple, fontWeight: '700' },
  calDot:            { width: 4, height: 4, borderRadius: 2 },

  legend:            { flexDirection: 'row', justifyContent: 'center', gap: 16, marginTop: 20, marginBottom: 10 },
  legendItem:        { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot:         { width: 6, height: 6, borderRadius: 3 },
  legendText:        { color: colors.textMuted, fontSize: 11, fontWeight: '500' },
});