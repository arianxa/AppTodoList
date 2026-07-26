import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Modal, TextInput,
  StyleSheet, Switch, TouchableWithoutFeedback, KeyboardAvoidingView, Platform, Keyboard
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFinanceContext } from '../../context/FinanceContext';
import { colors } from '../../theme/colors';
import { getAllCategories } from './financeUtils';
import { DeleteConfirmModal } from './FinanceModals';


const COLOR_OPTIONS = ['#8A9A84', '#A89070', '#7A8FA6', '#9A8AB0', '#B5897A', '#7A9E8A', '#C4A882', '#8A9EAA'];
const EMOJI_SUGGESTIONS = ['🛍️','🎮','🐶','🚗','🎓','💇','🎁','🧾','⚡','🍿'];

export default function CategoryPicker({ selected, onSelect, excludeIngresos = true, excludeIds = [], onToggleModal }) {
  const { customCategories, hiddenCategories, addCustomCategory, deleteCustomCategory, hideCategory, unhideCategory } = useFinanceContext();
  
  const [modalView, setModalView] = useState(null); // null | 'manage' | 'create'
  const [pendingDelete, setPendingDelete] = useState(null);
  const [label, setLabel] = useState('');
  const [emoji, setEmoji] = useState('🛍️');
  const [color, setColor] = useState(COLOR_OPTIONS[0]);

  const openView = (view) => {
    setModalView(view);
    if (onToggleModal) onToggleModal(true);
  };

  const closeModal = () => {
    Keyboard.dismiss();
    setModalView(null);
    if (onToggleModal) onToggleModal(false);
  };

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

  const allForManaging = getAllCategories(customCategories, [])
    .filter(c => !excludeIngresos || c.id !== 'ingresos')
    .filter(c => !excludeIds.includes(c.id));

  const handleCreate = async () => {
    if (!label.trim()) return;
    Keyboard.dismiss();
    const newCat = await addCustomCategory({ label: label.trim(), emoji: emoji || '📌', color });
    
    onSelect(newCat.id);
    setLabel(''); 
    setEmoji('🛍️'); 
    closeModal();
  };

  const handleEmojiChange = (text) => {
    if (!text) {
      setEmoji('');
      return;
    }
    const lastChar = Array.from(text).pop();
    setEmoji(lastChar);
  };

  const handleToggleVisible = (c) => {
    if (hiddenCategories.includes(c.id)) {
      unhideCategory(c.id);
    } else {
      hideCategory(c.id);
      if (selected === c.id) onSelect('otro');
    }
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.id.startsWith('custom-')) {
      deleteCustomCategory(pendingDelete.id);
    } else {
      hideCategory(pendingDelete.id);
    }
    if (selected === pendingDelete.id) onSelect('otro');
    setPendingDelete(null);
  };

  return (
    <View style={p.wrapper}>
      <View style={p.header}>
        <Text style={p.headerLabel}>Categoría</Text>
        <TouchableOpacity onPress={() => openView('manage')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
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
          <TouchableOpacity style={p.addChip} onPress={() => openView('create')}>
            <Ionicons name="add" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Bottom Sheet */}
      <Modal visible={!!modalView} transparent animationType="slide" onRequestClose={closeModal}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
          style={p.sheetOverlay}
        >
          {/* Fondo para cerrar al tocar fuera */}
          <TouchableWithoutFeedback onPress={closeModal}>
            <View style={StyleSheet.absoluteFill} />
          </TouchableWithoutFeedback>

          <View style={p.sheetCard}>
            {modalView === 'create' && (
              <ScrollView 
                showsVerticalScrollIndicator={false} 
                keyboardShouldPersistTaps="always" // 👈 Forzar respuesta táctil inmediata
              >
                <TouchableWithoutFeedback>
                  <View>
                    <View style={p.manageTopBar}>
                      <TouchableOpacity onPress={closeModal} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <Text style={{ fontSize: 15, color: '#75605C' }}>Cancelar</Text>
                      </TouchableOpacity>
                      
                      <Text style={p.sheetTitle}>Nueva categoría</Text>
                      
                      <TouchableOpacity 
                        onPress={handleCreate} 
                        disabled={!label.trim()} 
                        style={{ opacity: label.trim() ? 1 : 0.4 }}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Text style={{ fontSize: 15, fontWeight: '600', color: colors.primary }}>Crear</Text>
                      </TouchableOpacity>
                    </View>

                    <Text style={p.fieldLabel}>Nombre</Text>
                    <TextInput 
                      style={p.input} 
                      value={label} 
                      onChangeText={setLabel} 
                      placeholder="Ej: Mascotas" 
                      placeholderTextColor="#A0908C" 
                      maxLength={20} 
                    />

                    <Text style={p.fieldLabel}>Icono</Text>
                    <TextInput
                      style={[p.input, p.emojiInput]}
                      value={emoji}
                      onChangeText={handleEmojiChange}
                      placeholder="🙂"
                      placeholderTextColor="#A0908C"
                      autoCorrect={false}
                    />
                    <Text style={p.fieldHint}>Escribe cualquier emoji desde tu teclado o elige uno rápido:</Text>
                    
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                      {EMOJI_SUGGESTIONS.map(e => (
                        <TouchableOpacity 
                          key={e} 
                          onPress={() => setEmoji(e)} 
                          style={[p.emojiBtn, emoji === e && p.emojiBtnActive]}
                        >
                          <Text style={{ fontSize: 18 }}>{e}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    <Text style={[p.fieldLabel, { marginTop: 6 }]}>Color</Text>
                    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
                      {COLOR_OPTIONS.map(c => (
                        <TouchableOpacity 
                          key={c} 
                          onPress={() => setColor(c)} 
                          style={[p.colorDot, { backgroundColor: c }, color === c && p.colorDotActive]} 
                        />
                      ))}
                    </View>
                  </View>
                </TouchableWithoutFeedback>
              </ScrollView>
            )}

            {modalView === 'manage' && (
              <View>
                <View style={p.manageTopBar}>
                  <Text style={p.sheetTitle}>Gestionar categorías</Text>
                  <TouchableOpacity onPress={closeModal}>
                    <Ionicons name="close" size={22} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity style={p.newCategoryRow} onPress={() => setModalView('create')}>
                  <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
                  <Text style={p.newCategoryText}>Crear nueva categoría</Text>
                </TouchableOpacity>

                <ScrollView 
                  style={{ maxHeight: 320 }} 
                  showsVerticalScrollIndicator={true}
                  nestedScrollEnabled={true}
                  keyboardShouldPersistTaps="always"
                >
                  {allForManaging.map(c => {
                    const isHidden = hiddenCategories.includes(c.id);
                    const disabled = c.id === 'otro';

                    return (
                      <View key={c.id} style={p.manageRow}>
                        <Text style={p.manageEmoji}>{c.emoji}</Text>
                        <Text style={[p.manageLabel, isHidden && { color: colors.textMuted }]}>{c.label}</Text>

                        {!disabled && (
                          <View style={p.manageIcons}>
                            <Switch
                              value={!isHidden}
                              onValueChange={() => handleToggleVisible(c)}
                              trackColor={{ false: colors.surfaceContainerHigh, true: colors.primaryFixed }}
                              thumbColor={!isHidden ? colors.primary : '#fff'}
                            />
                            <TouchableOpacity onPress={() => setPendingDelete(c)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                              <Ionicons name="trash-outline" size={18} color="#BA1A1A" />
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </ScrollView>
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Alerta de confirmación */}
      <DeleteConfirmModal
  visible={!!pendingDelete}
  title={pendingDelete?.id.startsWith('custom-') ? 'Eliminar categoría' : 'Ocultar categoría'}
  message={
    pendingDelete?.id.startsWith('custom-')
      ? `¿Borrar "${pendingDelete?.label}" para siempre? Las transacciones ya guardadas con esta categoría no se borran.`
      : `"${pendingDelete?.label}" es una categoría del sistema y se ocultará de la lista. Podrás recuperarla activando el interruptor en "Gestionar categorías".`
  }
  onClose={() => setPendingDelete(null)}
  onConfirm={handleConfirmDelete}
/>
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
  
  sheetOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheetCard: { backgroundColor: '#FAF5F0', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: Platform.OS === 'ios' ? 36 : 20, maxHeight: '85%' },
  sheetTitle: { fontSize: 16, fontWeight: '600', color: '#2A201E' },
  
  alertOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 },
  alertCard: { backgroundColor: '#FAF5F0', borderRadius: 22, padding: 20, width: '100%', maxWidth: 340 },

  fieldLabel: { fontSize: 12, color: '#524340', marginBottom: 6 },
  fieldHint: { fontSize: 11, color: colors.textMuted, marginBottom: 8 },
  input: { backgroundColor: '#EFE6DF', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#2A201E', marginBottom: 12 },
  emojiInput: { fontSize: 20, textAlign: 'center', width: 64 },
  emojiBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#EFE6DF', alignItems: 'center', justifyContent: 'center' },
  emojiBtnActive: { backgroundColor: colors.primaryFixed },
  colorDot: { width: 26, height: 26, borderRadius: 13 },
  colorDotActive: { borderWidth: 2, borderColor: '#2A201E' },
  manageTopBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  newCategoryRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#EFE6DF', borderRadius: 12, padding: 12, marginBottom: 14 },
  newCategoryText: { fontSize: 13, fontWeight: '600', color: colors.primary },
  manageRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: colors.surfaceContainerHigh },
  manageEmoji: { fontSize: 16 },
  manageLabel: { flex: 1, fontSize: 13, color: colors.text },
  manageIcons: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  confirmTitle: { fontSize: 16, fontWeight: '600', color: '#2A201E', marginBottom: 8 },
  confirmText: { fontSize: 13, color: '#524340', lineHeight: 19 },
});