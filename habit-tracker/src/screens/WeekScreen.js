import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, SafeAreaView,
} from 'react-native';
import { SafeAreaView as SafeAreaViewContext } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useHabitsContext as useHabits } from '../context/HabitsContext';
import { colors } from '../theme/colors';

// ── Utilidades de fecha ───────────────────────────────
const fmt = (d) => d.toISOString().split('T')[0];

const getWeekDays = (referenceDate) => {
  const d = new Date(referenceDate);
  const day = d.getDay(); // 0 domingo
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

// ── Helpers de progreso ───────────────────────────────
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

// ── Componente fila de hábito interactiva ─────────────
function HabitRowInteractive({ habit, dayLog, onToggle, onIncrement, onDecrement }) {
  const v = dayLog[habit.id];
  const isDone =
    habit.type === 'boolean' ? v === true
    : habit.type === 'counter' ? (v || 0) >= (habit.goal || 1)
    : !!v;

  return (
    <View style={s.habitRow}>
      <View style={[s.habitIcon, { backgroundColor: habit.color }]}>
        <Text style={{ fontSize: 16 }}>{habit.emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.habitName}>{habit.name}</Text>
        {habit.type === 'counter' && (
          <Text style={s.habitSub}>{v || 0} / {habit.goal} {habit.unit}</Text>
        )}
        {habit.type === 'mood' && v && <Text style={s.habitSub}>{v}</Text>}
      </View>

      {habit.type === 'boolean' && (
        <TouchableOpacity onPress={onToggle}>
          <Ionicons
            name={isDone ? 'checkmark-circle' : 'ellipse-outline'}
            size={28}
            color={isDone ? '#5DCAA5' : colors.textMuted}
          />
        </TouchableOpacity>
      )}

      {habit.type === 'counter' && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity style={s.counterBtn} onPress={onDecrement}>
            <Ionicons name="remove" size={16} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity style={s.counterBtn} onPress={onIncrement}>
            <Ionicons name="add" size={16} color={colors.text} />
          </TouchableOpacity>
        </View>
      )}

      {habit.type === 'mood' && (
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {['😞','😐','🙂','😄'].map((m) => (
            <TouchableOpacity key={m} onPress={() => onToggle(m)}>
              <Text style={{ fontSize: 18, opacity: v === m ? 1 : 0.35 }}>{m}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

// ── Componente principal ──────────────────────────────
export default function WeekScreen() {
const navigation = useNavigation();
const { habits, logs, logHabit, logHabitForDate } = useHabits();
  const today = new Date();

  const [view, setView]           = useState('week'); // 'week' | 'month' | 'day'
  const [selectedDate, setSelectedDate] = useState(today);
  const [weekRef, setWeekRef]     = useState(today);
  const [monthRef, setMonthRef]   = useState({ year: today.getFullYear(), month: today.getMonth() });

  const weekDays  = getWeekDays(weekRef);
  const monthDays = getMonthDays(monthRef.year, monthRef.month);

  const selectDay = (date) => {
    setSelectedDate(date);
    setView('day');
  };

  // ── Vista: SEMANA ─────────────────────────────────
  const WeekView = () => {
    const prevWeek = () => { const d = new Date(weekRef); d.setDate(d.getDate() - 7); setWeekRef(d); };
    const nextWeek = () => { const d = new Date(weekRef); d.setDate(d.getDate() + 7); setWeekRef(d); };
    const selectedKey = fmt(selectedDate);
    const dayLog = logs[selectedKey] ?? {};

    return (
      <View style={{ flex: 1 }}>
        {/* Navegación semana */}
        <View style={s.navRow}>
          <TouchableOpacity onPress={prevWeek} style={s.navBtn}>
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <Text style={s.navTitle}>
            {weekDays[0].getDate()} — {weekDays[6].getDate()} {MONTH_NAMES[weekDays[6].getMonth()]}
          </Text>
          <TouchableOpacity onPress={nextWeek} style={s.navBtn}>
            <Ionicons name="chevron-forward" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Fila de días */}
        <View style={s.daysRow}>
          {weekDays.map((date, i) => {
            const key     = fmt(date);
            const isToday = key === fmt(today);
            const isSel   = key === selectedKey;
            const pct     = calcDayPercent(habits, logs, key);
            return (
              <TouchableOpacity
                key={key}
                style={[s.dayPill, isSel && s.dayPillActive]}
                onPress={() => setSelectedDate(date)}
              >
                <Text style={[s.dayName, isSel && s.dayTextActive]}>{DAY_NAMES_SHORT[i]}</Text>
                <Text style={[s.dayNum, isSel && s.dayTextActive, isToday && !isSel && { color: colors.purple }]}>
                  {date.getDate()}
                </Text>
                <View style={[s.dayDot, { backgroundColor: pct > 0 ? (pct === 100 ? '#5DCAA5' : colors.purple) : colors.card }]} />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Barra de progreso del día seleccionado */}
        <View style={s.progSection}>
          <Text style={s.progLabel}>
            {DAY_NAMES_FULL[weekDays.findIndex(d => fmt(d) === selectedKey)] ?? 'Día'} · {calcDayPercent(habits, logs, selectedKey)}% completado
          </Text>
          <View style={s.progBarBg}>
            <View style={[s.progBarFill, { width: `${calcDayPercent(habits, logs, selectedKey)}%` }]} />
          </View>
        </View>

        {/* Lista de hábitos del día */}
        <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
          {habits.length === 0 ? (
            <Text style={s.empty}>No tienes hábitos todavía.</Text>
          ) : (
            habits.map((habit) => (
      <HabitRowInteractive
    key={habit.id}
    habit={habit}
    dayLog={dayLog}
    onToggle={(moodVal) =>
      habit.type === 'mood'
        ? logHabitForDate(habit.id, moodVal, selectedKey)
        : logHabitForDate(habit.id, !dayLog[habit.id], selectedKey)
    }
    onIncrement={() => logHabitForDate(habit.id, (dayLog[habit.id] || 0) + 1, selectedKey)}
    onDecrement={() => {
      const cur = dayLog[habit.id] || 0;
      if (cur > 0) logHabitForDate(habit.id, cur - 1, selectedKey);
    }}
  />
            ))
          )}
        </ScrollView>
      </View>
    );
  };

  // ── Vista: MES ────────────────────────────────────
  const MonthView = () => {
    const { year, month } = monthRef;
    const prevMonth = () => {
      setMonthRef(month === 0 ? { year: year - 1, month: 11 } : { year, month: month - 1 });
    };
    const nextMonth = () => {
      setMonthRef(month === 11 ? { year: year + 1, month: 0 } : { year, month: month + 1 });
    };

    const daysCompleted = monthDays.filter(d => d && calcDayPercent(habits, logs, fmt(d)) === 100).length;
    const totalDaysSoFar = monthDays.filter(d => d && fmt(d) <= fmt(today)).length;
    const avgPct = totalDaysSoFar > 0
      ? Math.round(monthDays.filter(d => d).reduce((acc, d) => acc + calcDayPercent(habits, logs, fmt(d)), 0) / totalDaysSoFar)
      : 0;

    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {/* Navegación mes */}
        <View style={s.navRow}>
          <TouchableOpacity onPress={prevMonth} style={s.navBtn}>
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <Text style={s.navTitle}>{MONTH_NAMES[month]} {year}</Text>
          <TouchableOpacity onPress={nextMonth} style={s.navBtn}>
            <Ionicons name="chevron-forward" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Resumen del mes */}
        <View style={s.summaryRow}>
          <View style={s.summaryCard}>
            <Text style={s.summaryVal}>{daysCompleted}</Text>
            <Text style={s.summaryLbl}>días perfectos</Text>
          </View>
          <View style={s.summaryCard}>
            <Text style={s.summaryVal}>{avgPct}%</Text>
            <Text style={s.summaryLbl}>media del mes</Text>
          </View>
        </View>

        {/* Cabecera días semana */}
        <View style={s.calHeader}>
          {DAY_NAMES_SHORT.map(d => (
            <Text key={d} style={s.calHeaderText}>{d}</Text>
          ))}
        </View>

        {/* Grid del mes */}
        <View style={s.calGrid}>
          {monthDays.map((date, i) => {
            if (!date) return <View key={`empty-${i}`} style={s.calCell} />;
            const key     = fmt(date);
            const isToday = key === fmt(today);
            const isFuture = date > today;
            const pct     = calcDayPercent(habits, logs, key);
            const dotColor = isFuture ? colors.card : pct === 100 ? '#5DCAA5' : pct > 0 ? colors.purple : '#E8677A';

            return (
              <TouchableOpacity
                key={key}
                style={[s.calCell, isToday && s.calCellToday]}
                onPress={() => selectDay(date)}
              >
                <Text style={[s.calNum, isToday && s.calNumToday, isFuture && { color: colors.textMuted }]}>
                  {date.getDate()}
                </Text>
                {!isFuture && <View style={[s.calDot, { backgroundColor: dotColor }]} />}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Leyenda */}
        <View style={s.legend}>
          <View style={s.legendItem}><View style={[s.legendDot, { backgroundColor: '#5DCAA5' }]} /><Text style={s.legendText}>100%</Text></View>
          <View style={s.legendItem}><View style={[s.legendDot, { backgroundColor: colors.purple }]} /><Text style={s.legendText}>Parcial</Text></View>
          <View style={s.legendItem}><View style={[s.legendDot, { backgroundColor: '#E8677A' }]} /><Text style={s.legendText}>Sin datos</Text></View>
        </View>
      </ScrollView>
    );
  };

  // ── Vista: DÍA ────────────────────────────────────
  const DayView = () => {
    const key    = fmt(selectedDate);
    const dayLog = logs[key] ?? {};
    const pct    = calcDayPercent(habits, logs, key);
    const isToday = key === fmt(today);

    const prevDay = () => { const d = new Date(selectedDate); d.setDate(d.getDate() - 1); setSelectedDate(d); };
    const nextDay = () => { const d = new Date(selectedDate); d.setDate(d.getDate() + 1); setSelectedDate(d); };

    return (
      <View style={{ flex: 1 }}>
        <View style={s.navRow}>
          <TouchableOpacity onPress={prevDay} style={s.navBtn}>
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={{ alignItems: 'center' }}>
            <Text style={s.navTitle}>
              {selectedDate.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
            </Text>
            {isToday && <Text style={{ fontSize: 11, color: colors.purple }}>Hoy</Text>}
          </View>
          <TouchableOpacity onPress={nextDay} style={s.navBtn}>
            <Ionicons name="chevron-forward" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={s.progSection}>
          <Text style={s.progLabel}>{pct}% completado</Text>
          <View style={s.progBarBg}>
            <View style={[s.progBarFill, { width: `${pct}%` }]} />
          </View>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
          {habits.length === 0 ? (
            <Text style={s.empty}>No tienes hábitos todavía.</Text>
          ) : (
            habits.map((habit) => (
              <HabitRowInteractive
                key={habit.id}
                habit={habit}
                dayLog={dayLog}
                onToggle={(moodVal) =>
                  habit.type === 'mood'
                    ? logHabit(habit.id, moodVal)
                    : logHabit(habit.id, !dayLog[habit.id])
                }
                onIncrement={() => logHabit(habit.id, (dayLog[habit.id] || 0) + 1)}
                onDecrement={() => {
                  const cur = dayLog[habit.id] || 0;
                  if (cur > 0) logHabit(habit.id, cur - 1);
                }}
              />
            ))
          )}
        </ScrollView>
      </View>
    );
  };

  // ── Render principal ──────────────────────────────
  return (
<SafeAreaViewContext style={s.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.title}>Calendario</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TouchableOpacity
            onPress={() => navigation.navigate('Settings')}
            style={{ padding: 8 }}
          >
            <Ionicons name="settings-outline" size={22} color={colors.text} />
          </TouchableOpacity>
          <View style={s.viewSelector}>
            {[
              { id: 'day',   label: 'Día' },
              { id: 'week',  label: 'Semana' },
              { id: 'month', label: 'Mes' },
            ].map((v) => (
              <TouchableOpacity
                key={v.id}
                style={[s.viewBtn, view === v.id && s.viewBtnActive]}
                onPress={() => setView(v.id)}
              >
                <Text style={[s.viewBtnText, view === v.id && s.viewBtnTextActive]}>
                  {v.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {view === 'week'  && <WeekView />}
      {view === 'month' && <MonthView />}
      {view === 'day'   && <DayView />}
    </SafeAreaViewContext>
  );
}

// ── Estilos ───────────────────────────────────────────
const s = StyleSheet.create({
  container:        { flex: 1, backgroundColor: colors.background },
  header:           { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  title:            { color: colors.text, fontSize: 28, fontWeight: 'bold', marginBottom: 12 },

  viewSelector:     { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 12, padding: 3 },
  viewBtn:          { flex: 1, paddingVertical: 7, alignItems: 'center', borderRadius: 10 },
  viewBtnActive:    { backgroundColor: colors.purple },
  viewBtnText:      { color: colors.textMuted, fontSize: 13, fontWeight: '500' },
  viewBtnTextActive:{ color: '#fff', fontWeight: '600' },

  navRow:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  navBtn:           { padding: 6 },
  navTitle:         { color: colors.text, fontSize: 15, fontWeight: '600', textTransform: 'capitalize' },

  daysRow:          { flexDirection: 'row', paddingHorizontal: 12, gap: 4, marginBottom: 12 },
  dayPill:          { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 8, borderRadius: 12, backgroundColor: colors.card },
  dayPillActive:    { backgroundColor: colors.purple },
  dayName:          { fontSize: 10, color: colors.textMuted },
  dayNum:           { fontSize: 14, fontWeight: '600', color: colors.text },
  dayTextActive:    { color: '#fff' },
  dayDot:           { width: 5, height: 5, borderRadius: 3 },

  progSection:      { paddingHorizontal: 16, marginBottom: 12 },
  progLabel:        { color: colors.textMuted, fontSize: 12, marginBottom: 6, textTransform: 'capitalize' },
  progBarBg:        { height: 6, backgroundColor: colors.card, borderRadius: 3, overflow: 'hidden' },
  progBarFill:      { height: '100%', backgroundColor: colors.purple, borderRadius: 3 },

  habitRow:         { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginBottom: 8, backgroundColor: colors.card, padding: 12, borderRadius: 14 },
  habitIcon:        { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  habitName:        { color: colors.text, fontSize: 15, fontWeight: '500' },
  habitSub:         { color: colors.textMuted, fontSize: 12, marginTop: 2 },

  empty:            { color: colors.textMuted, textAlign: 'center', marginTop: 40 },
  counterBtn:       { backgroundColor: colors.card, width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },

  summaryRow:       { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginBottom: 16 },
  summaryCard:      { flex: 1, backgroundColor: colors.card, borderRadius: 14, padding: 14, alignItems: 'center' },
  summaryVal:       { color: colors.text, fontSize: 24, fontWeight: 'bold' },
  summaryLbl:       { color: colors.textMuted, fontSize: 12, marginTop: 2 },

  calHeader:        { flexDirection: 'row', paddingHorizontal: 16, marginBottom: 4 },
  calHeaderText:    { flex: 1, textAlign: 'center', color: colors.textMuted, fontSize: 12, fontWeight: '500' },
  calGrid:          { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16 },
  calCell:          { width: '14.28%', alignItems: 'center', paddingVertical: 6, gap: 3 },
  calCellToday:     { backgroundColor: colors.card, borderRadius: 10 },
  calNum:           { fontSize: 13, color: colors.text, fontWeight: '500' },
  calNumToday:      { color: colors.purple, fontWeight: '700' },
  calDot:           { width: 5, height: 5, borderRadius: 3 },

  legend:           { flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 16, marginBottom: 8 },
  legendItem:       { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot:        { width: 8, height: 8, borderRadius: 4 },
  legendText:       { color: colors.textMuted, fontSize: 12 },
});