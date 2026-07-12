import React, { useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFinanceContext } from '../../context/FinanceContext';
import { colors } from '../../theme/colors';
import { fmtMoney, txMonth, getLast6Months, TX_CATEGORIES, MONTH_NAMES } from './financeUtils';

const BAR_H = 70;

export default function ResumenTab({ selectedMonth, onPrevMonth, onNextMonth, onAddTx }) {
  const { transactions, deleteTransaction } = useFinanceContext();

  const monthTx = transactions.filter(t => txMonth(t.date) === selectedMonth);
  const totalIncome  = monthTx.filter(t => t.type === 'ingreso').reduce((s, t) => s + t.amount, 0);
  const totalExpense = monthTx.filter(t => t.type === 'gasto').reduce((s, t) => s + t.amount, 0);
  const balance = totalIncome - totalExpense;

  const last6 = useMemo(() => getLast6Months(), []);
  const chartData = useMemo(() => last6.map(month => {
    const txs = transactions.filter(t => txMonth(t.date) === month);
    return {
      month,
      label: MONTH_NAMES[parseInt(month.slice(5, 7)) - 1],
      income:  txs.filter(t => t.type === 'ingreso').reduce((s, t) => s + t.amount, 0),
      expense: txs.filter(t => t.type === 'gasto').reduce((s, t) => s + t.amount, 0),
    };
  }), [transactions]);

  const maxVal = Math.max(...chartData.map(d => Math.max(d.income, d.expense)), 1);

  // Mes label
  const [year, month] = selectedMonth.split('-');
  const monthLabel = `${MONTH_NAMES[parseInt(month) - 1]} ${year}`;

  // Comparativa mes anterior
  const prevMonth = (() => {
    const d = new Date(`${selectedMonth}-01`);
    d.setMonth(d.getMonth() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  })();
  const prevBalance = (() => {
    const txs = transactions.filter(t => txMonth(t.date) === prevMonth);
    const inc = txs.filter(t => t.type === 'ingreso').reduce((s, t) => s + t.amount, 0);
    const exp = txs.filter(t => t.type === 'gasto').reduce((s, t) => s + t.amount, 0);
    return inc - exp;
  })();
  const diffPct = prevBalance !== 0 ? Math.round(((balance - prevBalance) / Math.abs(prevBalance)) * 100) : null;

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

      {/* Bento resumen */}
      <View style={s.bentoGrid}>
        <View style={s.bentoBig}>
          <Text style={s.bentoLbl}>Balance del mes</Text>
          <Text style={[s.bentoBigVal, { color: balance >= 0 ? colors.primary : '#BA1A1A' }]}>
            {balance >= 0 ? '+' : ''}{fmtMoney(balance)}
          </Text>
          {diffPct !== null && (
            <Text style={s.bentoSub}>
              {diffPct >= 0 ? '↑' : '↓'} {Math.abs(diffPct)}% vs mes anterior
            </Text>
          )}
        </View>
        <View style={s.bentoCol}>
          <View style={s.bentoSm}>
            <Text style={s.bentoLbl}>Ingresos</Text>
            <Text style={[s.bentoSmVal, { color: colors.primary }]}>+{fmtMoney(totalIncome)}</Text>
          </View>
          <View style={s.bentoSm}>
            <Text style={s.bentoLbl}>Gastos</Text>
            <Text style={[s.bentoSmVal, { color: '#BA1A1A' }]}>-{fmtMoney(totalExpense)}</Text>
          </View>
        </View>
      </View>

      {/* Gráfica barras 6 meses */}
      <View style={s.chartCard}>
        <Text style={s.sectionTitle}>Últimos 6 meses</Text>
        <View style={s.chartBars}>
          {chartData.map(d => {
            const iH = Math.max(2, Math.round((d.income / maxVal) * BAR_H));
            const eH = Math.max(2, Math.round((d.expense / maxVal) * BAR_H));
            const isSelected = d.month === selectedMonth;
            return (
              <View key={d.month} style={s.barCol}>
                <View style={s.barWrap}>
                  {d.income > 0 && <View style={[s.barIncome, { height: iH, opacity: isSelected ? 1 : 0.5 }]} />}
                  {d.expense > 0 && <View style={[s.barExpense, { height: eH, opacity: isSelected ? 1 : 0.5 }]} />}
                </View>
                <Text style={[s.barLabel, isSelected && { color: colors.primary, fontWeight: '600' }]}>{d.label}</Text>
              </View>
            );
          })}
        </View>
        <View style={s.legend}>
          <View style={s.legendItem}><View style={[s.legendDot, { backgroundColor: colors.primary }]} /><Text style={s.legendText}>Ingresos</Text></View>
          <View style={s.legendItem}><View style={[s.legendDot, { backgroundColor: '#E8677A' }]} /><Text style={s.legendText}>Gastos</Text></View>
        </View>
      </View>

      {/* Transacciones */}
      <Text style={s.sectionTitle}>Transacciones de {MONTH_NAMES[parseInt(month) - 1]}</Text>
      {monthTx.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyEmoji}>💸</Text>
          <Text style={s.emptyText}>Sin transacciones este mes.</Text>
        </View>
      ) : (
        <View style={s.txWrap}>
          {monthTx.map(tx => {
            const cat = TX_CATEGORIES.find(c => c.id === tx.category) ?? TX_CATEGORIES[TX_CATEGORIES.length - 1];
            const dateStr = new Date(tx.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
            return (
              <TouchableOpacity
                key={tx.id}
                style={s.txRow}
                onLongPress={() => deleteTransaction(tx.id)}
                delayLongPress={600}
              >
                <View style={[s.txIcon, { backgroundColor: tx.type === 'ingreso' ? colors.primaryFixed : colors.surfaceContainerHigh }]}>
                  <Text style={{ fontSize: 15 }}>{cat.emoji}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Text style={s.txName}>{tx.concept}</Text>
                    {tx.recurring && <View style={s.fixedBadge}><Text style={s.fixedText}>fijo</Text></View>}
                  </View>
                  <Text style={s.txCat}>{cat.label} · {dateStr}</Text>
                </View>
                <Text style={tx.type === 'ingreso' ? s.txPos : s.txNeg}>
                  {tx.type === 'ingreso' ? '+' : '-'}{fmtMoney(tx.amount)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
      <Text style={s.hint}>Mantén pulsado para eliminar una transacción</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  monthSel:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, backgroundColor: colors.surfaceContainer, borderRadius: 20, paddingVertical: 8, marginBottom: 14 },
  monthArrow:     { padding: 4 },
  monthLabel:     { fontSize: 14, fontWeight: '600', color: colors.text },

  bentoGrid:      { flexDirection: 'row', gap: 10, marginBottom: 12 },
  bentoBig:       { flex: 1.1, backgroundColor: colors.primaryFixed, borderRadius: 18, padding: 14 },
  bentoCol:       { flex: 1, gap: 10 },
  bentoSm:        { flex: 1, backgroundColor: colors.surfaceContainer, borderRadius: 18, padding: 12 },
  bentoLbl:       { fontSize: 10, color: colors.textMuted, marginBottom: 4 },
  bentoBigVal:    { fontSize: 22, fontWeight: '700' },
  bentoSmVal:     { fontSize: 15, fontWeight: '600' },
  bentoSub:       { fontSize: 10, color: colors.textMuted, marginTop: 4 },

  chartCard:      { backgroundColor: colors.surfaceContainer, borderRadius: 18, padding: 14, marginBottom: 16 },
  chartBars:      { flexDirection: 'row', alignItems: 'flex-end', height: 90, gap: 4, marginBottom: 6 },
  barCol:         { flex: 1, alignItems: 'center', gap: 4 },
  barWrap:        { width: '100%', flexDirection: 'column', justifyContent: 'flex-end', height: BAR_H, gap: 2 },
  barIncome:      { width: '100%', borderRadius: 3, backgroundColor: colors.primary },
  barExpense:     { width: '100%', borderRadius: 3, backgroundColor: '#E8677A' },
  barLabel:       { fontSize: 9, color: colors.textMuted },
  legend:         { flexDirection: 'row', gap: 14, marginTop: 4 },
  legendItem:     { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot:      { width: 7, height: 7, borderRadius: 4 },
  legendText:     { fontSize: 11, color: colors.textMuted },

  sectionTitle:   { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 10 },

  txWrap:         { backgroundColor: colors.surfaceContainer, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 8 },
  txRow:          { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: colors.surfaceContainerHigh },
  txIcon:         { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  txName:         { fontSize: 13, fontWeight: '500', color: colors.text },
  txCat:          { fontSize: 11, color: colors.textMuted },
  txPos:          { fontSize: 13, fontWeight: '600', color: colors.primary },
  txNeg:          { fontSize: 13, fontWeight: '600', color: '#BA1A1A' },
  fixedBadge:     { backgroundColor: colors.surfaceContainerHigh, borderRadius: 8, paddingHorizontal: 5, paddingVertical: 1 },
  fixedText:      { fontSize: 9, color: colors.textMuted },

  empty:          { alignItems: 'center', paddingVertical: 32 },
  emptyEmoji:     { fontSize: 32, marginBottom: 8 },
  emptyText:      { color: colors.textMuted, fontSize: 14 },
  hint:           { fontSize: 11, color: colors.textMuted, textAlign: 'center', marginTop: 4 },
});