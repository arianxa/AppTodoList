// components/finance/CategoryPicker.js
//
// Ya NO monta su propio <Modal>. Antes lo hacía, y como este componente
// vive dentro de otros formularios que también son <Modal> (TxModal,
// BudgetModal, EditExpenseModal...), al ocultar el modal padre para evitar
// que chocaran dos <Modal> nativos a la vez, se desmontaba también este
// componente — y con él, el modal de categorías que acababa de abrirse.
// Ahora solo pide al modal global (CategoryManagerModal, montado una vez
// en la raíz de la app) que se abra, pasándole lo que necesita.

import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFinanceContext } from '../../context/FinanceContext';
import { colors } from '../../theme/colors';
import { getAllCategories } from './financeUtils';
import { useCategoryPickerModal } from '../../context/CategoryPickerModalContext';

export default function CategoryPicker({ selected, onSelect, excludeIngresos = true, excludeIds = [], onToggleModal }) {
  const { customCategories, hiddenCategories } = useFinanceContext();
  const { open } = useCategoryPickerModal();

  const rawCategories = getAllCategories(customCategories, hiddenCategories)
    .filter(c => !excludeIngresos || c.id !== 'ingresos')
    .filter(c => !excludeIds.includes(c.id));

  const visibleOnly = React.useMemo(() => {
    const selectedIdx = rawCategories.findIndex(c => c.id === selected);
    if (selectedIdx > 0 && rawCategories[selectedIdx].id.startsWith('custom-')) {
      const selectedItem = rawCategories[selectedIdx];
      const rest = rawCategories.filter((_, idx) => idx !== selectedIdx);
      return [selectedItem, ...rest];
    }
    return rawCategories;
  }, [rawCategories, selected]);

  const openWithView = (view) => {
    // Avisa al formulario padre para que se oculte a sí mismo (evita dos
    // <Modal> nativos a la vez). Ahora es seguro: el modal de categorías
    // ya no vive dentro del padre, así que ocultarlo no lo afecta.
    if (onToggleModal) onToggleModal(true);
    open({
      view,
      selected,
      onSelect,
      excludeIngresos,
      excludeIds,
      onClose: () => { if (onToggleModal) onToggleModal(false); },
    });
  };

  return (
    <View style={p.wrapper}>
      <View style={p.header}>
        <Text style={p.headerLabel}>Categoría</Text>
        <TouchableOpacity onPress={() => openWithView('manage')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="pencil" size={15} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {visibleOnly.map(c => (
            <TouchableOpacity
              key={c.id}
              style={[p.chip, selected === c.id && p.chipActive]}
              onPress={() => onSelect(c.id)}
            >
              <Text style={p.emoji}>{c.emoji}</Text>
              <Text style={[p.text, selected === c.id && { color: colors.primary }]}>{c.label}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={p.addChip} onPress={() => openWithView('create')}>
            <Ionicons name="add" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const p = StyleSheet.create({
  wrapper: { marginTop: 12, marginBottom: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  headerLabel: { fontSize: 12, color: colors.textMuted },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.surfaceContainer },
  chipActive: { backgroundColor: colors.primaryFixed },
  emoji: { fontSize: 14 },
  text: { fontSize: 12, color: colors.textMuted },
  addChip: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
});