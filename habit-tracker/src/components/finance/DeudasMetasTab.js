import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFinanceContext } from '../../context/FinanceContext';
import { colors } from '../../theme/colors';
import { fmtMoney } from './financeUtils';

export default function DeudasMetasTab({ onAddDebt, onAddGoal, onEditDebt, onEditGoal }) {
  const { debts, goals, deleteDebt, deleteGoal } = useFinanceContext();

  const totalDebt = debts.reduce((s, d) => s + d.amount, 0);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

      {/* DEUDAS */}
      <View style={s.sectionRow}>
        <Text style={s.sectionTitle}>Deudas</Text>
        <TouchableOpacity onPress={onAddDebt} style={s.addSmBtn}>
          <Ionicons name="add" size={16} color={colors.primary} />
          <Text style={s.addSmText}>Añadir</Text>
        </TouchableOpacity>
      </View>

      {debts.length === 0 ? (
        <TouchableOpacity style={s.emptyCard} onPress={onAddDebt}>
          <Text style={s.emptyEmoji}>🙌</Text>
          <Text style={s.emptyText}>Sin deudas registradas</Text>
          <Text style={s.emptyHint}>Toca para añadir</Text>
        </TouchableOpacity>
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 4 }}>
            {debts.map(d => (
              <TouchableOpacity
                key={d.id}
                style={s.debtCard}
                onPress={() => onEditDebt(d)}
                onLongPress={() => deleteDebt(d.id)}
                delayLongPress={600}
              >
                <Text style={s.debtIc}>💸</Text>
                <Text style={s.debtNm} numberOfLines={2}>{d.name}</Text>
                <Text style={s.debtAm}>{fmtMoney(d.amount)}</Text>
                {d.note ? <Text style={s.debtNt} numberOfLines={2}>{d.note}</Text> : null}
              </TouchableOpacity>
            ))}
            {/* Botón añadir inline */}
            <TouchableOpacity style={s.debtAddCard} onPress={onAddDebt}>
              <Ionicons name="add-circle-outline" size={28} color={colors.outline} />
              <Text style={s.debtAddText}>Añadir</Text>
            </TouchableOpacity>
          </ScrollView>

          <View style={s.debtTotal}>
            <Text style={s.debtTotalLbl}>Total deuda</Text>
            <Text style={s.debtTotalVal}>{fmtMoney(totalDebt)}</Text>
          </View>
          <Text style={s.hint}>Mantén pulsado una tarjeta para eliminarla</Text>
        </>
      )}

      <View style={{ height: 20 }} />

      {/* OBJETIVOS */}
      <View style={s.sectionRow}>
        <Text style={s.sectionTitle}>Objetivos de ahorro</Text>
        <TouchableOpacity onPress={onAddGoal} style={s.addSmBtn}>
          <Ionicons name="add" size={16} color={colors.primary} />
          <Text style={s.addSmText}>Añadir</Text>
        </TouchableOpacity>
      </View>

      {goals.length === 0 ? (
        <TouchableOpacity style={s.emptyCard} onPress={onAddGoal}>
          <Text style={s.emptyEmoji}>🎯</Text>
          <Text style={s.emptyText}>Sin objetivos todavía</Text>
          <Text style={s.emptyHint}>Toca para añadir</Text>
        </TouchableOpacity>
      ) : (
        goals.map(g => {
          const pct = g.target > 0 ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
          const remaining = Math.max(0, g.target - g.saved);
          return (
            <TouchableOpacity
              key={g.id}
              style={s.goalCard}
              onPress={() => onEditGoal(g)}
              onLongPress={() => deleteGoal(g.id)}
              delayLongPress={600}
            >
              <View style={s.goalInner}>
                <View style={{ flex: 1 }}>
                  <Text style={s.goalNm}>{g.emoji} {g.name}</Text>
                  <View style={s.goalRow}>
                    <Text style={s.goalAmt}>Ahorrado: {fmtMoney(g.saved)}</Text>
                    <Text style={s.goalAmt}>Meta: {fmtMoney(g.target)}</Text>
                  </View>
                  <View style={s.goalProgBg}>
                    <View style={[s.goalProgFill, { width: `${pct}%` }]} />
                  </View>
                  <Text style={s.goalFt}>Faltan {fmtMoney(remaining)}</Text>
                </View>
                <View style={s.goalCircle}>
                  <Text style={s.goalCircleText}>{pct}%</Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        })
      )}
      {goals.length > 0 && <Text style={s.hint}>Toca para editar · Mantén pulsado para eliminar</Text>}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  sectionRow:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle:   { fontSize: 15, fontWeight: '600', color: colors.text },
  addSmBtn:       { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primaryFixed, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  addSmText:      { fontSize: 12, color: colors.primary, fontWeight: '600' },

  emptyCard:      { backgroundColor: colors.surfaceContainer, borderRadius: 18, padding: 24, alignItems: 'center', marginBottom: 8 },
  emptyEmoji:     { fontSize: 32, marginBottom: 8 },
  emptyText:      { fontSize: 14, fontWeight: '500', color: colors.text, marginBottom: 4 },
  emptyHint:      { fontSize: 12, color: colors.textMuted },

  debtCard:       { width: 150, backgroundColor: colors.surfaceContainer, borderRadius: 18, padding: 14 },
  debtIc:         { fontSize: 22, marginBottom: 6 },
  debtNm:         { fontSize: 12, fontWeight: '600', color: colors.text, marginBottom: 4, lineHeight: 16 },
  debtAm:         { fontSize: 18, fontWeight: '700', color: '#BA1A1A', marginBottom: 4 },
  debtNt:         { fontSize: 11, color: colors.textMuted, lineHeight: 15 },
  debtAddCard:    { width: 100, backgroundColor: colors.surfaceContainerLow, borderRadius: 18, borderWidth: 1.5, borderColor: colors.outlineVariant, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 14 },
  debtAddText:    { fontSize: 12, color: colors.outline },

  debtTotal:      { backgroundColor: colors.surfaceContainerHigh, borderRadius: 14, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  debtTotalLbl:   { fontSize: 13, color: colors.textMuted },
  debtTotalVal:   { fontSize: 17, fontWeight: '700', color: '#BA1A1A' },

  goalCard:       { backgroundColor: colors.primaryFixed, borderRadius: 18, padding: 14, marginBottom: 10 },
  goalInner:      { flexDirection: 'row', alignItems: 'center', gap: 14 },
  goalNm:         { fontSize: 14, fontWeight: '600', color: colors.primary, marginBottom: 6 },
  goalRow:        { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  goalAmt:        { fontSize: 11, color: colors.textMuted },
  goalProgBg:     { height: 5, backgroundColor: colors.surfaceContainerHigh, borderRadius: 3, overflow: 'hidden' },
  goalProgFill:   { height: '100%', backgroundColor: colors.primary, borderRadius: 3 },
  goalFt:         { fontSize: 11, color: colors.primary, marginTop: 4 },
  goalCircle:     { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  goalCircleText: { fontSize: 13, fontWeight: '700', color: colors.onPrimary },

  hint:           { fontSize: 11, color: colors.textMuted, textAlign: 'center', marginTop: 6 },
});