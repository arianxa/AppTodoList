import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Modal, StyleSheet, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { useSettings } from '../../context/SettingsContext';
import { getText } from '../../utils/i18n';
import { useKeyboardOffset } from '../../hooks/useKeyboardOffset';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PRIORITIES, INITIAL_CATEGORIES, isOverdue, todayKey, sheetStyles as m } from '../../utils/taskUtils';

// ── Formulario añadir/editar (hoja inferior grande) ───
export function TaskModal({ visible, onClose, onSave, editingTask, categories }) {
  const { settings } = useSettings();
  const t = (key) => getText(key, settings.language);
  const kbHeight = useKeyboardOffset();
  const insets = useSafeAreaInsets();
  const [title, setTitle]       = useState(editingTask?.title ?? '');
  const [category, setCategory] = useState(editingTask?.category ?? 'personal');
  const [priority, setPriority] = useState(editingTask?.priority ?? 'media');
  const [hasDate, setHasDate]   = useState(!!editingTask?.dueDate);
  const [dueDate, setDueDate]   = useState(editingTask?.dueDate ?? todayKey);
  const [note, setNote]         = useState(editingTask?.note ?? '');
  const [subtasks, setSubtasks] = useState(editingTask?.subtasks ?? []);
  const [newSubtask, setNewSubtask] = useState('');

  const isValid = title.trim().length > 0;

  const handleAddSubtask = () => {
    const text = newSubtask.trim();
    if (!text) return;
    setSubtasks(prev => [...prev, { id: Date.now().toString(), text, done: false }]);
    setNewSubtask('');
  };

  const handleRemoveSubtask = (id) => {
    setSubtasks(prev => prev.filter(st => st.id !== id));
  };

  const handleSave = () => {
    if (!isValid) return;
    onSave({
      ...(editingTask ?? {}),
      title: title.trim(),
      category,
      priority,
      dueDate: hasDate ? dueDate : null,
      note: note.trim() || null,
      subtasks,
    });
    onClose();
  };

  // Reset al abrir
  React.useEffect(() => {
    if (visible) {
      setTitle(editingTask?.title ?? '');
      setCategory(editingTask?.category ?? 'personal');
      setPriority(editingTask?.priority ?? 'media');
      setHasDate(!!editingTask?.dueDate);
      setDueDate(editingTask?.dueDate ?? todayKey);
      setNote(editingTask?.note ?? '');
      setSubtasks(editingTask?.subtasks ?? []);
      setNewSubtask('');
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={m.overlay}>
        <View style={[m.sheet, { paddingBottom: Math.max(20, insets.bottom + 12), marginBottom: kbHeight }]}>
          <View style={m.handle} />
          {/* Header */}
          <View style={m.topBar}>
            <TouchableOpacity onPress={onClose}>
              <Text style={m.cancel}>{t('cancel')}</Text>
            </TouchableOpacity>
            <Text style={m.topTitle}>{editingTask ? t('editTask') : t('newTask')}</Text>
            <TouchableOpacity onPress={handleSave} disabled={!isValid}>
              <Text style={[m.save, !isValid && m.saveDisabled]}>{t('save')}</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ maxHeight: '100%' }}>
            {/* Título */}
            <Text style={m.label}>Título</Text>
            <TextInput
              style={m.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Ej: Llamar al dentista"
              placeholderTextColor={colors.textMuted}
              maxLength={60}
              autoFocus
            />

            {/* Categoría */}
            <Text style={m.label}>Categoría</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={m.chipRow}>
              {categories.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={[m.chip, category === c.id && m.chipActive]}
                  onPress={() => setCategory(c.id)}
                >
                  <Text style={m.chipEmoji}>{c.emoji}</Text>
                  <Text style={[m.chipText, category === c.id && m.chipTextActive]}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Prioridad */}
            <Text style={m.label}>Prioridad</Text>
            <View style={m.priorityRow}>
              {PRIORITIES.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  style={[m.priorityBtn, priority === p.id && { backgroundColor: p.color }]}
                  onPress={() => setPriority(p.id)}
                >
                  <Text style={[m.priorityText, priority === p.id && { color: '#fff' }]}>{p.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Fecha */}
            <View style={m.dateRow}>
              <Text style={m.label}>Fecha límite</Text>
              <Switch
                value={hasDate}
                onValueChange={setHasDate}
                trackColor={{ false: colors.card, true: colors.purple }}
                thumbColor="#fff"
              />
            </View>
            {hasDate && (
              <TextInput
                style={m.input}
                value={dueDate}
                onChangeText={setDueDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textMuted}
                keyboardType="numbers-and-punctuation"
                maxLength={10}
              />
            )}

            {/* Subtareas */}
            <Text style={m.label}>Subtareas (opcional)</Text>
            {subtasks.length > 0 && (
              <View style={m.subtasksList}>
                {subtasks.map((st, i) => (
                  <View key={st.id} style={[m.subtaskRow, i > 0 && m.subtaskRowDivider]}>
                    <Text style={m.subtaskRowText} numberOfLines={1}>{st.text}</Text>
                    <TouchableOpacity onPress={() => handleRemoveSubtask(st.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
            <View style={[m.addSubtaskRow, { marginTop: subtasks.length > 0 ? 8 : 0 }]}>
              <TextInput
                style={[m.input, { flex: 1, marginBottom: 0 }]}
                value={newSubtask}
                onChangeText={setNewSubtask}
                placeholder="Ej: Reservar furgoneta"
                placeholderTextColor={colors.textMuted}
                onSubmitEditing={handleAddSubtask}
                returnKeyType="done"
                blurOnSubmit={false}
              />
              <TouchableOpacity style={m.addSubtaskBtn} onPress={handleAddSubtask}>
                <Ionicons name="add" size={20} color={colors.purple} />
              </TouchableOpacity>
            </View>

            {/* Notas */}
            <Text style={m.label}>Notas (opcional)</Text>
            <TextInput
              style={[m.input, m.noteInput]}
              value={note}
              onChangeText={setNote}
              placeholder="Ej: Código de la puerta, quién llevar, detalles..."
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={3}
              maxLength={200}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ── Vista de detalle (lectura, estilo app de notas) ───
// Se abre al tocar una tarjeta. Aquí se puede completar la tarea y marcar
// subtareas, pero no se editan campos: para eso está el lápiz de arriba.
// No lleva TextInput propio (es de solo lectura salvo toggles), así que no
// necesita el ajuste de teclado.
export function TaskDetailSheet({ visible, task, categories, onClose, onEdit, onDelete, onToggle, onToggleSubtask, onToggleAllSubtasks }) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const insets = useSafeAreaInsets();

  React.useEffect(() => {
    if (visible) setConfirmingDelete(false);
  }, [visible, task?.id]);

  if (!task) return null;

  const cat = (categories || INITIAL_CATEGORIES).find(c => c.id === task.category) ?? (categories || INITIAL_CATEGORIES)[0];
  const prio = PRIORITIES.find(p => p.id === task.priority) ?? PRIORITIES[1];
  const overdue = !task.completed && isOverdue(task.dueDate);
  const hasSubtasks = Array.isArray(task.subtasks) && task.subtasks.length > 0;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={m.overlay}>
        <View style={[m.sheet, { paddingBottom: Math.max(20, insets.bottom + 12) }]}>
          <View style={m.handle} />

          {/* Header: cerrar a la izquierda, editar/eliminar a la derecha */}
          <View style={d.topBar}>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="chevron-down" size={24} color={colors.textMuted} />
            </TouchableOpacity>
            <View style={d.topBarActions}>
              <TouchableOpacity onPress={onEdit} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={d.topBarBtn}>
                <Ionicons name="pencil-outline" size={20} color={colors.text} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setConfirmingDelete(true)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={d.topBarBtn}>
                <Ionicons name="trash-outline" size={20} color="#E8677A" />
              </TouchableOpacity>
            </View>
          </View>

          {confirmingDelete ? (
            <View style={d.confirmBar}>
              <Text style={d.confirmText} numberOfLines={2}>¿Eliminar "{task.title}"?</Text>
              <View style={{ flexDirection: 'row', gap: 20 }}>
                <TouchableOpacity onPress={() => setConfirmingDelete(false)}>
                  <Text style={m.cancel}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={onDelete}>
                  <Text style={[m.save, { color: '#E8677A' }]}>Eliminar</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: '100%' }}>
              {/* Título + completar */}
              <View style={d.titleRow}>
                <TouchableOpacity
                  onPress={() => (hasSubtasks ? onToggleAllSubtasks(task) : onToggle())}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name={task.completed ? 'checkmark-circle' : 'ellipse-outline'}
                    size={26}
                    color={task.completed ? '#5DCAA5' : colors.textMuted}
                  />
                </TouchableOpacity>
                <Text style={[d.title, task.completed && d.titleDone]}>{task.title}</Text>
              </View>

              {/* Categoría / prioridad / fecha */}
              <View style={d.badgeRow}>
                <View style={d.badge}>
                  <Text style={d.badgeText}>{cat.emoji} {cat.label}</Text>
                </View>
                <View style={[d.badge, { backgroundColor: prio.color + '22' }]}>
                  <View style={[d.prioDot, { backgroundColor: prio.color }]} />
                  <Text style={[d.badgeText, { color: prio.color }]}>{prio.label}</Text>
                </View>
                {!!task.dueDate && (
                  <View style={d.badge}>
                    <Text style={[d.badgeText, overdue && { color: '#E8677A' }]}>{overdue ? '⚠️ ' : ''}{task.dueDate}</Text>
                  </View>
                )}
              </View>

     

              {/* Subtareas */}
              {hasSubtasks && (
                <View style={d.section}>
                  <Text style={m.label}>Subtareas</Text>
                  {task.subtasks.map((st) => (
                    <TouchableOpacity
                      key={st.id}
                      style={d.subtaskRow}
                      activeOpacity={0.7}
                      onPress={() => onToggleSubtask(task, st.id)}
                    >
                      <Ionicons
                        name={st.done ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={st.done ? colors.primary : colors.textMuted}
                      />
                      <Text style={[d.subtaskText, st.done && d.subtaskTextDone]}>{st.text}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
                       {/* Notas */}
              {!!task.note && (
                <View style={d.section}>
                  <Text style={m.label}>Notas</Text>
                  <Text style={d.noteText}>{task.note}</Text>
                </View>
              )}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

// ── Tarjeta de tarea ───────────────────────────────────
// Tocar la tarjeta abre la vista de detalle (lectura). Mantener pulsado
// inicia el flujo de "mover a otra categoría".
export function TaskCard({ task, onToggle, onToggleAllSubtasks, onOpen, categories, onPickStart }) {
  const cat  = (categories || INITIAL_CATEGORIES).find(c => c.id === task.category) ?? (categories || INITIAL_CATEGORIES)[0];
  const prio = PRIORITIES.find(p => p.id === task.priority) ?? PRIORITIES[1];
  const overdue = !task.completed && isOverdue(task.dueDate);
  const hasSubtasks = Array.isArray(task.subtasks) && task.subtasks.length > 0;
  const doneCount = hasSubtasks ? task.subtasks.filter(st => st.done).length : 0;

  return (
    <TouchableOpacity
      style={[s.taskCard, task.completed && s.taskCardDone]}
      onPress={onOpen}
      onLongPress={() => {
        if (onPickStart) onPickStart(task);
      }}
      delayLongPress={400}
      activeOpacity={0.9}
    >
      <View style={[s.prioBar, { backgroundColor: prio.color }]} />

      <TouchableOpacity
        style={s.checkbox}
        onPress={() => (hasSubtasks ? onToggleAllSubtasks(task) : onToggle())}
      >
        <Ionicons
          name={task.completed ? 'checkmark-circle' : 'ellipse-outline'}
          size={24}
          color={task.completed ? '#5DCAA5' : colors.textMuted}
        />
      </TouchableOpacity>

      <View style={s.taskInfo}>
        <Text style={[s.taskTitle, task.completed && s.taskTitleDone]}>{task.title}</Text>
        <View style={s.taskMeta}>
          <Text style={s.taskMetaText}>{cat.emoji} {cat.label}</Text>
          {task.dueDate ? (
            <Text style={[s.taskMetaText, overdue && { color: '#E8677A' }]}>· {overdue ? '⚠️ ' : ''}{task.dueDate}</Text>
          ) : null}
          {hasSubtasks && (
            <Text style={s.taskMetaText}>· {doneCount}/{task.subtasks.length} subtareas</Text>
          )}
        </View>

        {!!task.note && (
          <View style={s.noteContainer}>
            <Ionicons name="document-text-outline" size={12} color={colors.textMuted} />
            <Text style={s.noteText} numberOfLines={2}>{task.note}</Text>
          </View>
        )}
      </View>

      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} style={{ marginLeft: 4 }} />
    </TouchableOpacity>
  );
}

// ── Estilos de tarjeta ─────────────────────────────────
const s = StyleSheet.create({
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceContainer,
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  taskCardDone: {
    opacity: 0.65,
  },
  prioBar: {
    width: 4,
    alignSelf: 'stretch',
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
  },
  checkbox: {
    padding: 10,
    marginLeft: 12,
  },
  taskInfo: {
    flex: 1,
    paddingLeft: 8,
  },
  taskTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  taskMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  taskMetaText: {
    color: colors.textMuted,
    fontSize: 12,
  },
  noteContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
    marginTop: 6,
  },
  noteText: {
    color: colors.textMuted,
    fontSize: 12,
    fontStyle: 'italic',
    flex: 1,
  },
});

// ── Estilos de la vista de detalle ────────────────────
const d = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  topBarActions: {
    flexDirection: 'row',
    gap: 18,
  },
  topBarBtn: {
    padding: 2,
  },
  confirmBar: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  confirmText: {
    color: colors.text,
    fontSize: 14,
    flex: 1,
    marginRight: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  title: {
    color: colors.text,
    fontSize: 21,
    fontWeight: '700',
    flex: 1,
  },
  titleDone: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.card,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  badgeText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
  prioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  section: {
    marginTop: 12,
  },
  noteText: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
  },
  subtaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  subtaskText: {
    color: colors.text,
    fontSize: 15,
    flex: 1,
  },
  subtaskTextDone: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
});