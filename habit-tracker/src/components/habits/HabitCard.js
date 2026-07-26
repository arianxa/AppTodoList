import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';

export default function HabitCard({ habit, value, onToggle, onIncrement, onDecrement, onEdit, onDelete }) {
  const [menuVisible, setMenuVisible] = useState(false);

  const isDone =
    habit.type === 'boolean'
      ? value === true
      : habit.type === 'counter'
      ? (value || 0) >= (habit.goal || 1)
      : !!value;

  const subtitleText =
    habit.type === 'counter' && habit.goal
      ? `${habit.goal} ${habit.unit || ''}`.trim()
      : '';

  return (
    <>
      <TouchableOpacity
        style={[styles.card, isDone && styles.cardDone]}
        onLongPress={() => setMenuVisible(true)}
        delayLongPress={400}
        activeOpacity={0.9}
      >
        <View style={styles.cardTop}>
          <View style={[styles.iconCircle, { backgroundColor: habit.color || colors.primaryContainer }]}> 
            <Text style={styles.emoji}>{habit.emoji}</Text>
          </View>

          <View style={styles.content}>
            <View style={styles.titleRow}>
              <View style={styles.titleLeft}>
                <Text style={styles.name}>{habit.name}</Text>
                {habit.reminder ? (
                  <Text style={styles.reminder}>⏰ {habit.reminder}</Text>
                ) : null}
                {subtitleText ? <Text style={styles.subtitle}>{subtitleText}</Text> : null}
              </View>

              <View style={styles.topActions}>
                {habit.type === 'boolean' ? (
                  <TouchableOpacity
                    style={[styles.toggleBtn, isDone ? styles.toggleBtnActive : styles.toggleBtnInactive]}
                    onPress={onToggle}
                  >
                    <View style={[styles.toggleThumb, isDone && styles.toggleThumbActive]} />
                  </TouchableOpacity>
                ) : habit.type === 'counter' ? (
                  <View style={styles.counterControlsTop}>
                    <TouchableOpacity style={styles.counterBtn} onPress={onDecrement}>
                      <Ionicons name="remove" size={18} color={colors.text} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.counterBtn} onPress={onIncrement}>
                      <Ionicons name="add" size={18} color={colors.text} />
                    </TouchableOpacity>
                  </View>
                ) : habit.type === 'mood' ? (
                  <View style={styles.moodRowTop}>
                    {['😞', '😐', '🙂', '😄'].map((m) => (
                      <TouchableOpacity key={m} onPress={() => onToggle(m)}>
                        <Text style={[styles.moodEmoji, value === m && styles.moodSelected]}>{m}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : null}
              </View>
            </View>

            {habit.type === 'counter' ? (
              <Text style={styles.progressDetailCompact}>
                {value || 0} / {habit.goal || 0} {habit.unit || ''}
              </Text>
            ) : null}
          </View>
        </View>
      </TouchableOpacity>

      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={() => setMenuVisible(false)}
        >
          <View style={styles.menu}>
            <View style={styles.menuHeader}>
              <Text style={styles.menuEmoji}>{habit.emoji}</Text>
              <Text style={styles.menuTitle}>{habit.name}</Text>
            </View>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => { setMenuVisible(false); onEdit?.(habit); }}
            >
              <Ionicons name="pencil-outline" size={20} color={colors.text} />
              <Text style={styles.menuItemText}>Editar hábito</Text>
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => { setMenuVisible(false); onDelete?.(habit.id); }}
            >
              <Ionicons name="trash-outline" size={20} color="#E8677A" />
              <Text style={[styles.menuItemText, { color: '#E8677A' }]}>Eliminar hábito</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceContainer,
    borderRadius: 24,
    padding: 18,
    marginHorizontal: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  cardDone: {
    borderWidth: 1,
    borderColor: colors.primaryContainer,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emoji: { fontSize: 24 },
  content: { flex: 1 },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  titleLeft: {
    flex: 1,
  },
  topActions: {
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
  },
  name: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 8,
    lineHeight: 18,
  },
  reminder: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  progressDetailCompact: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 10,
  },
  toggleBtn: {
    width: 40,
    height: 24,
    borderRadius: 999,
    justifyContent: 'center',
    padding: 3,
  },
  toggleBtnInactive: {
    backgroundColor: colors.surfaceContainerHigh,
  },
  toggleBtnActive: {
    backgroundColor: colors.primary,
  },
  toggleThumb: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.surfaceContainerLowest,
    alignSelf: 'flex-start',
  },
  toggleThumbActive: {
    alignSelf: 'flex-end',
    backgroundColor: colors.onPrimary,
  },
  counterControlsTop: {
    flexDirection: 'row',
    gap: 8,
  },
  counterBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.surfaceContainerHighest,
    justifyContent: 'center',
    alignItems: 'center',
  },
  moodRowTop: {
    flexDirection: 'row',
    gap: 8,
  },
  moodEmoji: {
    fontSize: 22,
    opacity: 0.35,
  },
  moodSelected: {
    opacity: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menu: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    width: 300,
    overflow: 'hidden',
  },
  menuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceContainerHigh,
  },
  menuEmoji: { fontSize: 26 },
  menuTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
  },
  menuItemText: { color: colors.text, fontSize: 16 },
  menuDivider: {
    height: 1,
    backgroundColor: colors.surfaceContainerHigh,
    marginHorizontal: 16,
  },
});