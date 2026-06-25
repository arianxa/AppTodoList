import React, { useMemo, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useHabitsContext as useHabits } from '../context/HabitsContext';
import { colors } from '../theme/colors';

// ── Utilidades ────────────────────────────────────────
const fmt = (d) => d.toISOString().split('T')[0];

const getLast7Days = () =>
  Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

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

const calcStreak = (habits, logs) => {
  let current = 0;
  let best = 0;
  let temp = 0;
  const today = new Date();

  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = fmt(d);
    const pct = calcDayPercent(habits, logs, key);
    if (pct === 100) {
      if (i === 0 || current > 0) current++;
      temp++;
      if (temp > best) best = temp;
    } else {
      if (i === 0) current = 0;
      temp = 0;
    }
  }
  return { current, best };
};

const calcMonthPercent = (habits, logs) => {
  const today = new Date();
  const days = [];
  for (let i = 1; i <= today.getDate(); i++) {
    days.push(new Date(today.getFullYear(), today.getMonth(), i));
  }
  if (!days.length) return 0;
  const total = days.reduce((acc, d) => acc + calcDayPercent(habits, logs, fmt(d)), 0);
  return Math.round(total / days.length);
};

const calcHabitStats = (habits, logs) => {
  const last30 = Array.from({ length: 30 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return fmt(d);
  });

  return habits.map((h) => {
    let done = 0;
    last30.forEach((key) => {
      const v = logs[key]?.[h.id];
      if (h.type === 'boolean' && v === true) done++;
      else if (h.type === 'counter' && (v || 0) >= (h.goal || 1)) done++;
      else if (h.type === 'mood' && v) done++;
    });
    return { ...h, pct: Math.round((done / 30) * 100) };
  }).sort((a, b) => b.pct - a.pct);
};

// ── Componente principal ──────────────────────────────
export default function StatsScreen() {
  const navigation = useNavigation();
  const { habits, logs } = useHabits();
  const [selectedHabit, setSelectedHabit] = useState(null);

  const last7 = useMemo(() => getLast7Days(), []);
  const { current, best } = useMemo(() => calcStreak(habits, logs), [habits, logs]);
  const monthPct = useMemo(() => calcMonthPercent(habits, logs), [habits, logs]);
  const habitStats = useMemo(() => calcHabitStats(habits, logs), [habits, logs]);

  const DAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

  // Datos gráfica: si hay hábito seleccionado muestra ese, si no muestra % general
  const chartData = last7.map((date) => {
    const key = fmt(date);
    if (selectedHabit) {
      const v = logs[key]?.[selectedHabit.id];
      let val = 0;
      if (selectedHabit.type === 'boolean') val = v === true ? 100 : 0;
      else if (selectedHabit.type === 'counter') val = Math.min(100, Math.round(((v || 0) / (selectedHabit.goal || 1)) * 100));
      else if (selectedHabit.type === 'mood') val = v ? 100 : 0;
      return { date, key, val };
    }
    return { date, key, val: calcDayPercent(habits, logs, key) };
  });

  const maxVal = Math.max(...chartData.map(d => d.val), 1);
  const today = fmt(new Date());

  return (
    <SafeAreaView style={s.container} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>

        {/* Header */}
        <View style={s.header}>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>Estadísticas</Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('Settings')}
            style={{ padding: 8 }}
          >
            <Ionicons name="settings-outline" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Tarjetas resumen */}
        <View style={s.cardsRow}>
          <View style={s.card}>
            <Text style={s.cardEmoji}>🔥</Text>
            <Text style={s.cardVal}>{current}</Text>
            <Text style={s.cardLbl}>Racha actual</Text>
          </View>
          <View style={s.card}>
            <Text style={s.cardEmoji}>🏆</Text>
            <Text style={s.cardVal}>{best}</Text>
            <Text style={s.cardLbl}>Mejor racha</Text>
          </View>
          <View style={s.card}>
            <Text style={s.cardEmoji}>📅</Text>
            <Text style={s.cardVal}>{monthPct}%</Text>
            <Text style={s.cardLbl}>Este mes</Text>
          </View>
        </View>

        {/* Gráfica 7 días */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Últimos 7 días</Text>
            {selectedHabit && (
              <TouchableOpacity onPress={() => setSelectedHabit(null)}>
                <Text style={s.clearFilter}>Ver todos ✕</Text>
              </TouchableOpacity>
            )}
          </View>
          {selectedHabit && (
            <View style={s.filterBadge}>
              <Text style={s.filterBadgeText}>{selectedHabit.emoji} {selectedHabit.name}</Text>
            </View>
          )}
          <View style={s.chart}>
            <View style={s.chartBars}>
              {chartData.map(({ date, key, val }, i) => {
                const isToday = key === today;
                const barH = Math.max(4, Math.round((val / maxVal) * 120));
                return (
                  <View key={key} style={s.barCol}>
                    <Text style={s.barPct}>{val > 0 ? `${val}%` : ''}</Text>
                    <View style={s.barBg}>
                      <View style={[
                        s.barFill,
                        { height: barH, backgroundColor: val === 100 ? '#5DCAA5' : colors.purple },
                        isToday && s.barToday,
                      ]} />
                    </View>
                    <Text style={[s.barLabel, isToday && { color: colors.purple, fontWeight: '600' }]}>
                      {DAY_LABELS[date.getDay() === 0 ? 6 : date.getDay() - 1]}
                    </Text>
                    <Text style={s.barDate}>{date.getDate()}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {/* Ranking de hábitos */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Hábitos — últimos 30 días</Text>
          <Text style={s.sectionSub}>Toca uno para ver en la gráfica</Text>
          {habitStats.map((h, i) => (
            <TouchableOpacity
              key={h.id}
              style={[s.habitRow, selectedHabit?.id === h.id && s.habitRowSelected]}
              onPress={() => setSelectedHabit(selectedHabit?.id === h.id ? null : h)}
            >
              <Text style={s.rankNum}>{i + 1}</Text>
              <View style={[s.habitIcon, { backgroundColor: h.color }]}>
                <Text style={{ fontSize: 14 }}>{h.emoji}</Text>
              </View>
              <Text style={s.habitName}>{h.name}</Text>
              <View style={s.habitBarBg}>
                <View style={[
                  s.habitBarFill,
                  { width: `${h.pct}%`, backgroundColor: h.pct >= 80 ? '#5DCAA5' : h.pct >= 50 ? colors.purple : '#E8677A' }
                ]} />
              </View>
              <Text style={s.habitPct}>{h.pct}%</Text>
            </TouchableOpacity>
          ))}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

// ── Estilos ───────────────────────────────────────────
const s = StyleSheet.create({
  container:      { flex: 1, backgroundColor: colors.background },
  header:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8 },
  title:          { color: colors.text, fontSize: 28, fontWeight: 'bold' },

  cardsRow:       { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginBottom: 20 },
  card:           { flex: 1, backgroundColor: colors.card, borderRadius: 16, padding: 14, alignItems: 'center' },
  cardEmoji:      { fontSize: 22, marginBottom: 4 },
  cardVal:        { color: colors.text, fontSize: 22, fontWeight: 'bold' },
  cardLbl:        { color: colors.textMuted, fontSize: 11, marginTop: 2, textAlign: 'center' },

  section:        { marginHorizontal: 16, marginBottom: 24 },
  sectionHeader:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  sectionTitle:   { color: colors.text, fontSize: 17, fontWeight: '600', marginBottom: 4 },
  sectionSub:     { color: colors.textMuted, fontSize: 12, marginBottom: 12 },
  clearFilter:    { color: colors.purple, fontSize: 13 },
  filterBadge:    { backgroundColor: colors.card, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4, alignSelf: 'flex-start', marginBottom: 10 },
  filterBadgeText:{ color: colors.text, fontSize: 13 },

  chart:          { backgroundColor: colors.card, borderRadius: 16, padding: 16 },
  chartBars:      { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 160 },
  barCol:         { flex: 1, alignItems: 'center', gap: 4 },
  barPct:         { color: colors.textMuted, fontSize: 9, height: 14 },
  barBg:          { width: '60%', height: 120, justifyContent: 'flex-end' },
  barFill:        { width: '100%', borderRadius: 6, minHeight: 4 },
  barToday:       { opacity: 1 },
  barLabel:       { color: colors.textMuted, fontSize: 11 },
  barDate:        { color: colors.textMuted, fontSize: 9 },

  habitRow:       { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: 14, padding: 12, marginBottom: 8 },
  habitRowSelected: { borderWidth: 1.5, borderColor: colors.purple },
  rankNum:        { color: colors.textMuted, fontSize: 13, width: 18, textAlign: 'center' },
  habitIcon:      { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  habitName:      { color: colors.text, fontSize: 14, flex: 1 },
  habitBarBg:     { width: 60, height: 6, backgroundColor: colors.background, borderRadius: 3, overflow: 'hidden' },
  habitBarFill:   { height: '100%', borderRadius: 3 },
  habitPct:       { color: colors.textMuted, fontSize: 12, width: 32, textAlign: 'right' },
});