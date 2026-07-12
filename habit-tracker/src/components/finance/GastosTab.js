import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Svg } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg2, { Circle, Text as SvgText } from 'react-native-svg';
import { useFinanceContext } from '../../context/FinanceContext';
import { colors } from '../../theme/colors';
import { fmtMoney, txMonth, TX_CATEGORIES, MONTH_NAMES } from './financeUtils';

const DONUT_R = 40;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_R;

export default function GastosTab({ selectedMonth, onPrevMonth, onNextMonth }) {
  const { transactions, budgets, deleteBudget, editBudget } = useFinanceContext();

  const [year, month] = selectedMonth.split('-');
  const monthLabel = `${MONTH_NAMES[parseInt(month) - 1]} ${year}`;

  const monthTx = transactions.filter(t => txMonth(t.date) === selectedMonth && t.type === 'gasto');
  const totalExpense = monthTx.reduce((s, t) => s + t.amount, 0);

  // Gastos por categoría
  const byCategory = useMemo(() => {
    const map = {};
    monthTx.forEach(t => { map[t.category] = (map[t.category] || 0) + t.amount; });
    return Object.entries(map)
      .map(([id, amount]) => ({ id, amount, cat: TX_CATEGORIES.find(c => c.id === id) ?? TX_CATEGORIES[TX_CATEGORIES.length - 1] }))
      .sort((a, b) => b.amount - a.amount);
  }, [monthTx]);

  // Donut data
  const donutData = byCategory.slice(0, 5);
  let offset = 0;
  const segments = donutData.map(d => {
    const pct = totalExpense > 0 ? d.amount / totalExpense : 0;
    const dash = pct * DONUT_CIRCUMFERENCE;
    const seg = { ...d, pct, dash, offset };
    offset += dash;
    return seg;
  });

  const totalBudget = budgets.reduce((s, b) => s + b.limit, 0);
  const budgetPct = totalBudget > 0 ? Math.min(100, Math.round((totalExpense / totalBudget) * 100)) : 0;

  const spentByCategory = useMemo(() => {
    const map = {};
    monthTx.forEach(t => { map[t.category] = (map[t.category] || 0) + t.amount; });
    return map;
  }, [monthTx]);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

      {/* Selector mes */}
      <View style={s.monthSel}>
        <TouchableOpacity onPress={onPrevMonth} style={s.monthArrow}>
          <Ionicons name="chevron-back" size={18} color={colors.primary} />
        </TouchableOpacity>
        <Text style={s.monthLabel}>{monthLabel}</Text>
        <TouchableOpacity onPress={onNextMonth} style={s.monthArrow}>
          <Ionicons name="chevron-forward" size={18} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Donut */}
      {byCategory.length > 0 ? (
        <View style={s.donutCard}>
          <Text style={s.sectionTitle}>¿En qué se va el dinero?</Text>
          <View style={s.donutWrap}>
            <Svg2 width={120} height={120} viewBox="0 0 110 110">
              <Circle cx="55" cy="55" r={DONUT_R} fill="none" stroke={colors.surfaceContainerHigh} strokeWidth="18" />
              {segments.map((seg, i) => (
                <Circle
                  key={seg.id}
                  cx="55" cy="55" r={DONUT_R}
                  fill="none"
                  stroke={seg.cat.color}
                  strokeWidth="18"
                  strokeDasharray={`${seg.dash} ${DONUT_CIRCUMFERENCE - seg.dash}`}
                  strokeDashoffset={-seg.offset}
                  transform="rotate(-90 55 55)"
                />
              ))}
              <SvgText x="55" y="51" textAnchor="middle" fontSize="12" fontWeight="600" fill={colors.text}>{fmtMoney(totalExpense)}</SvgText>
              <SvgText x="55" y="63" textAnchor="middle" fontSize="9" fill={colors.textMuted}>este mes</SvgText>
            </Svg2>
            <View style={s.donutLegend}>
              {segments.map(seg => (
                <View key={seg.id} style={s.legendRow}>
                  <View style={[s.legendDot, { backgroundColor: seg.cat.color }]} />
                  <Text style={s.legendName}>{seg.cat.label}</Text>
                  <Text style={s.legendPct}>{Math.round(seg.pct * 100)}%</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      ) : (
        <View style={s.empty}>
          <Text style={s.emptyEmoji}>📊</Text>
          <Text style={s.emptyText}>Sin gastos este mes.</Text>
        </View>
      )}

      {/* Presupuestos */}
      {budgets.length > 0 && (
        <>
          <View style={s.budgetTotal}>
            <Text style={s.bentoLbl}>Gastado este mes</Text>
            <Text style={s.bentoBigVal}>
              {fmtMoney(totalExpense)}{' '}
              <Text style={{ fontSize: 13, fontWeight: '400', color: colors.textMuted }}>de {fmtMoney(totalBudget)}</Text>
            </Text>
            <View style={s.progBg}>
              <View style={[s.progFill, { width: `${budgetPct}%`, backgroundColor: budgetPct >= 100 ? '#BA1A1A' : colors.primary }]} />
            </View>
            <Text style={s.bentoSub}>{budgetPct}% del presupuesto total</Text>
          </View>

          <Text style={s.sectionTitle}>Por categoría</Text>
          {budgets.map(b => {
            const cat = TX_CATEGORIES.find(c => c.id === b.category) ?? TX_CATEGORIES[TX_CATEGORIES.length - 1];
            const spent = spentByCategory[b.category] || 0;
            const pct = Math.min(100, Math.round((spent / b.limit) * 100));
            const over = spent > b.limit;
            return (
              <TouchableOpacity
                key={b.id}
                style={s.budgetRow}
                onLongPress={() => deleteBudget(b.id)}
                delayLongPress={600}
              >
                <View style={s.budgetHdr}>
                  <Text style={s.budgetName}>{cat.emoji} {cat.label}</Text>
                  <Text style={s.budgetAmts}>{fmtMoney(spent)} / {fmtMoney(b.limit)} · {pct}%</Text>
                </View>
                <View style={s.progBg}>
                  <View style={[s.progFill, { width: `${pct}%`, backgroundColor: over ? '#BA1A1A' : cat.color }]} />
                </View>
                {over && <Text style={s.overText}>⚠️ Límite superado</Text>}
              </TouchableOpacity>
            );
          })}
          <Text style={s.hint}>Mantén pulsado un presupuesto para eliminarlo</Text>
        </>
      )}

      {budgets.length === 0 && (
        <View style={[s.empty, { marginTop: 16 }]}>
          <Text style={s.emptyEmoji}>📋</Text>
          <Text style={s.emptyText}>Añade presupuestos con el botón +</Text>
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  monthSel:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, backgroundColor: colors.surfaceContainer, borderRadius: 20, paddingVertical: 8, marginBottom: 14 },
  monthArrow:   { padding: 4 },
  monthLabel:   { fontSize: 14, fontWeight: '600', color: colors.text },

  donutCard:    { backgroundColor: colors.surfaceContainer, borderRadius: 18, padding: 14, marginBottom: 14 },
  donutWrap:    { flexDirection: 'row', alignItems: 'center', gap: 16 },
  donutLegend:  { flex: 1, gap: 6 },
  legendRow:    { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot:    { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  legendName:   { fontSize: 11, color: colors.text, flex: 1 },
  legendPct:    { fontSize: 11, color: colors.textMuted },

  sectionTitle: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 10 },

  budgetTotal:  { backgroundColor: colors.primaryFixed, borderRadius: 18, padding: 14, marginBottom: 14 },
  bentoLbl:     { fontSize: 10, color: colors.textMuted, marginBottom: 4 },
  bentoBigVal:  { fontSize: 20, fontWeight: '700', color: colors.primary, marginBottom: 8 },
  bentoSub:     { fontSize: 10, color: colors.textMuted, marginTop: 4 },
  progBg:       { height: 5, backgroundColor: colors.surfaceContainerHigh, borderRadius: 3, overflow: 'hidden' },
  progFill:     { height: '100%', borderRadius: 3 },

  budgetRow:    { backgroundColor: colors.surfaceContainer, borderRadius: 14, padding: 13, marginBottom: 8 },
  budgetHdr:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  budgetName:   { fontSize: 13, fontWeight: '500', color: colors.text },
  budgetAmts:   { fontSize: 11, color: colors.textMuted },
  overText:     { fontSize: 11, color: '#BA1A1A', marginTop: 3 },

  empty:        { alignItems: 'center', paddingVertical: 24 },
  emptyEmoji:   { fontSize: 32, marginBottom: 8 },
  emptyText:    { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
  hint:         { fontSize: 11, color: colors.textMuted, textAlign: 'center', marginTop: 4 },
});