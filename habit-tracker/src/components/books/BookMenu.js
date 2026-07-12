import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';

export default function BookMenu({ book, visible, onClose, onEdit, onDelete }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={s.menuOverlay} activeOpacity={1} onPress={onClose}>
        <View style={s.menu}>
          <View style={s.menuHeader}>
            <Text style={s.menuTitle} numberOfLines={1}>{book?.title}</Text>
          </View>
          <TouchableOpacity style={s.menuItem} onPress={() => { onClose(); onEdit(); }}>
            <Ionicons name="pencil-outline" size={20} color={colors.text} />
            <Text style={s.menuItemText}>Editar</Text>
          </TouchableOpacity>
          <View style={s.menuDivider} />
          <TouchableOpacity style={s.menuItem} onPress={() => { onClose(); onDelete(); }}>
            <Ionicons name="trash-outline" size={20} color="#E8677A" />
            <Text style={[s.menuItemText, { color: '#E8677A' }]}>Eliminar</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const s = StyleSheet.create({
  menuOverlay:  { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  menu:         { backgroundColor: colors.surfaceContainerLowest, borderRadius: 20, width: 280, overflow: 'hidden' },
  menuHeader:   { padding: 16, borderBottomWidth: 0.5, borderBottomColor: colors.outlineVariant },
  menuTitle:    { color: colors.text, fontSize: 15, fontWeight: '600' },
  menuItem:     { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  menuItemText: { color: colors.text, fontSize: 15 },
  menuDivider:  { height: 0.5, backgroundColor: colors.outlineVariant, marginHorizontal: 16 },
});