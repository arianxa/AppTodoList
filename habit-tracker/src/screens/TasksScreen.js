import React, { useState, useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  Modal, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTasksContext } from '../context/TasksContext';
import { colors } from '../theme/colors';
import { useSettings } from '../context/SettingsContext';
import { getText } from '../utils/i18n';
import { INITIAL_CATEGORIES, sheetStyles as m } from '../utils/taskUtils';
import { useKeyboardOffset } from '../hooks/useKeyboardOffset';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TaskModal, TaskDetailSheet, TaskCard } from '../components/tasks/taskComponents';

// ── Pantalla principal ────────────────────────────────
export default function TasksScreen() {
  const navigation = useNavigation();
  const { tasks, addTask, toggleTask, editTask, deleteTask } = useTasksContext();
  const { settings } = useSettings();
  const t = (key) => getText(key, settings.language);
  const kbHeight = useKeyboardOffset();
  const insets = useSafeAreaInsets();
  const [selectedCategories, setSelectedCategories] = useState(['personal', 'trabajo']);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [categories, setCategories] = useState(INITIAL_CATEGORIES);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryEmoji, setNewCategoryEmoji] = useState('📌');
  const [pickedTaskId, setPickedTaskId] = useState(null);
  const [reassignModalVisible, setReassignModalVisible] = useState(false);
  const [reassignTarget, setReassignTarget] = useState(null);
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
  const [reassignPromptVisible, setReassignPromptVisible] = useState(false);
  const [detailTaskId, setDetailTaskId] = useState(null);

  const allSelected = selectedCategories.length === categories.length;
  const detailTask = tasks.find(t => t.id === detailTaskId) ?? null;

  const filtered = useMemo(() => {
    return tasks.filter(t => selectedCategories.includes(t.category))
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const prioOrder = { alta: 0, media: 1, baja: 2 };
        return (prioOrder[a.priority] ?? 1) - (prioOrder[b.priority] ?? 1);
      });
  }, [tasks, selectedCategories]);

  const groupedByCategory = useMemo(() => {
    const grouped = {};
    filtered.forEach(task => {
      if (!grouped[task.category]) grouped[task.category] = [];
      grouped[task.category].push(task);
    });
    return grouped;
  }, [filtered]);

  const toggleCategory = (catId) => {
    setSelectedCategories(prev =>
      prev.includes(catId) ? prev.filter(c => c !== catId) : [...prev, catId]
    );
  };

  const handleSave = (task) => {
    if (editingTask) {
      editTask({ ...task, id: editingTask.id });
    } else {
      addTask({ ...task, id: Date.now().toString() });
    }
    setEditingTask(null);
  };

  // Marca/desmarca una subtarea suelta, y sincroniza el "completada" de la
  // tarea padre en función de si TODAS las subtareas quedan hechas o no.
  const handleToggleSubtask = (task, subtaskId) => {
    const updatedSubtasks = task.subtasks.map(st =>
      st.id === subtaskId ? { ...st, done: !st.done } : st
    );
    const allDone = updatedSubtasks.every(st => st.done);
    editTask({ ...task, subtasks: updatedSubtasks, completed: allDone });
  };

  // Al tocar el círculo principal de una tarea con subtareas: si no estaban
  // todas hechas, las marca todas; si ya estaban todas hechas, las desmarca.
  const handleToggleAllSubtasks = (task) => {
    const allDone = task.subtasks.every(st => st.done);
    const newStatus = !allDone;
    const updatedSubtasks = task.subtasks.map(st => ({ ...st, done: newStatus }));
    editTask({ ...task, subtasks: updatedSubtasks, completed: newStatus });
  };

  return (
    <SafeAreaView style={s.container} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Header principal */}
        <View style={s.topBar}>
          <Text style={s.title}>{t('organizeDay')}</Text>
          <TouchableOpacity style={s.settingsBtn} onPress={() => navigation.navigate('Settings')}>
            <Ionicons name="settings-outline" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
        <View style={s.subtitleBlock}>
          <Text style={s.headerSubtitle}>{t('focusTasks')}</Text>
        </View>

        {/* Chips de categoría + Botón crear categoría */}
        {pickedTaskId && (
          <View style={s.pickBanner}>
            <Text style={{ color: colors.text }}>Tarea seleccionada. Toca una categoría para moverla.</Text>
            <TouchableOpacity onPress={() => setPickedTaskId(null)}>
              <Text style={{ color: colors.purple, fontWeight: '700' }}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        )}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.categoriesRow} contentContainerStyle={{ paddingHorizontal: 16, gap: 10, alignItems: 'center' }}>
          {/* Chip "Todas": acceso rápido para seleccionar todas las categorías de golpe */}
          <TouchableOpacity
            style={[s.categoryChip, allSelected && s.categoryChipActive]}
            onPress={() => setSelectedCategories(categories.map(c => c.id))}
          >
            <Text style={[s.categoryLabel, allSelected && s.categoryLabelActive]}>Todas</Text>
          </TouchableOpacity>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[s.categoryChip, selectedCategories.includes(cat.id) && s.categoryChipActive]}
              onPress={() => {
                if (pickedTaskId) {
                  const t = tasks.find(x => x.id === pickedTaskId);
                  if (t) editTask({ ...t, category: cat.id });
                  setPickedTaskId(null);
                } else {
                  toggleCategory(cat.id);
                }
              }}
              onLongPress={() => {
                setEditingCategory(cat);
                setNewCategoryName(cat.label);
                setNewCategoryEmoji(cat.emoji);
                setCategoryModalVisible(true);
              }}>
              <Text style={s.categoryEmoji}>{cat.emoji}</Text>
              <Text style={[s.categoryLabel, selectedCategories.includes(cat.id) && s.categoryLabelActive]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity 
            style={s.categoryAddBtn}
            onPress={() => {
              setEditingCategory(null);
              setNewCategoryName('');
              setNewCategoryEmoji('📌');
              setCategoryModalVisible(true);
            }}
          >
            <Ionicons name="add" size={20} color={colors.primary} />
          </TouchableOpacity>
        </ScrollView>

        {/* Lista de tareas por categoría */}
        <View style={s.tasksWrapper}>
          {Object.entries(groupedByCategory).length === 0 ? (
            <View style={s.empty}>
              <Text style={s.emptyEmoji}>✅</Text>
              <Text style={s.emptyText}>Todas las tareas completadas</Text>
            </View>
          ) : (
            Object.entries(groupedByCategory).map(([categoryId, categoryTasks]) => {
              const cat = categories.find(c => c.id === categoryId);
              return (
                <View key={categoryId}>
                  <View style={s.categoryHeader}>
                    <Ionicons name="checkmark-circle" size={18} color={colors.textMuted} />
                    <Text style={s.categoryHeaderText}>{cat?.label.toUpperCase()}</Text>
                  </View>
                  {categoryTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onToggle={() => toggleTask(task.id)}
                      onToggleAllSubtasks={handleToggleAllSubtasks}
                      categories={categories}
                      onOpen={() => setDetailTaskId(task.id)}
                      onPickStart={() => setPickedTaskId(task.id)}
                    />
                  ))}
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Botón flotante para crear tareas */}
      <TouchableOpacity
        style={s.fab}
        onPress={() => { setEditingTask(null); setModalVisible(true); }}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Modal de tarea (formulario de edición) */}
      <TaskModal
        visible={modalVisible}
        onClose={() => { setModalVisible(false); setEditingTask(null); }}
        onSave={handleSave}
        editingTask={editingTask}
        categories={categories}
      />

      {/* Vista de detalle (lectura) al tocar una tarjeta */}
      <TaskDetailSheet
        visible={!!detailTaskId}
        task={detailTask}
        categories={categories}
        onClose={() => setDetailTaskId(null)}
        onEdit={() => {
          setEditingTask(detailTask);
          setDetailTaskId(null);
          setModalVisible(true);
        }}
        onDelete={() => {
          deleteTask(detailTaskId);
          setDetailTaskId(null);
        }}
        onToggle={() => toggleTask(detailTaskId)}
        onToggleSubtask={handleToggleSubtask}
        onToggleAllSubtasks={handleToggleAllSubtasks}
      />

      {/* Modal de crear categoría */}
      <Modal visible={categoryModalVisible} transparent animationType="slide" onRequestClose={() => setCategoryModalVisible(false)}>
        <View style={m.overlay}>
          <View style={[m.sheet, { paddingBottom: Math.max(20, insets.bottom + 12), marginBottom: kbHeight }]}>
            <View style={m.handle} />
            <View style={m.topBar}>
              <TouchableOpacity onPress={() => setCategoryModalVisible(false)}>
                <Text style={m.cancel}>Cancelar</Text>
              </TouchableOpacity>
              <Text style={m.topTitle}>{editingCategory ? 'Editar categoría' : 'Nueva categoría'}</Text>
              <TouchableOpacity onPress={() => {
                if (!newCategoryName.trim()) return;
                if (editingCategory) {
                  setCategories(prev => prev.map(c => c.id === editingCategory.id ? { ...c, label: newCategoryName.trim(), emoji: newCategoryEmoji } : c));
                } else {
                  const catId = newCategoryName.toLowerCase().replace(/\s+/g, '_');
                  const newCat = { id: catId, label: newCategoryName.trim(), emoji: newCategoryEmoji };
                  setCategories(prev => [...prev, newCat]);
                  setSelectedCategories(prev => [...prev, catId]);
                }
                setEditingCategory(null);
                setNewCategoryName('');
                setNewCategoryEmoji('📌');
                setCategoryModalVisible(false);
              }} disabled={!newCategoryName.trim()}>
                <Text style={[m.save, !newCategoryName.trim() && m.saveDisabled]}>{editingCategory ? 'Guardar' : 'Crear'}</Text>
              </TouchableOpacity>
            </View>
            <Text style={m.label}>Nombre</Text>
            <TextInput
              style={m.input}
              value={newCategoryName}
              onChangeText={setNewCategoryName}
              placeholder="Ej: Compras"
              placeholderTextColor={colors.textMuted}
              autoFocus
            />
            <Text style={m.label}>Icono (puedes escribir uno)</Text>
            <TextInput
              style={[m.input, { marginBottom: 12 }]}
              value={newCategoryEmoji}
              onChangeText={setNewCategoryEmoji}
              placeholder="Ej: 🎯"
              placeholderTextColor={colors.textMuted}
              maxLength={4}
            />
            <Text style={m.label}>Sugeridos</Text>
            <View style={m.emojiRow}>
              {['🛍️', '🎯', '🏃', '📖', '🎨', '💬', '🔧', '📌'].map((emoji) => (
                <TouchableOpacity
                  key={emoji}
                  style={[m.emojiBtn, newCategoryEmoji === emoji && m.emojiBtnActive]}
                  onPress={() => setNewCategoryEmoji(emoji)}
                >
                  <Text style={m.emojiSmall}>{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {editingCategory && (
              <TouchableOpacity style={[m.deleteBtn]} onPress={() => {
                const affected = tasks.filter(t => t.category === editingCategory.id);
                const count = affected.length;
                if (count > 0) {
                  const fallback = categories.find(c => c.id !== editingCategory.id)?.id ?? 'otro';
                  setReassignTarget(fallback);
                  setReassignPromptVisible(true);
                } else {
                  // usar modal de confirmación en lugar de Alert para robustez
                  setDeleteConfirmVisible(true);
                }
              }}>
                <Ionicons name="trash-outline" size={18} color="#E8677A" />
                <Text style={m.deleteText}>  Eliminar categoría</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>

      {/* Confirmación local para eliminar categoría sin tareas */}
      <Modal visible={deleteConfirmVisible} transparent animationType="fade" onRequestClose={() => setDeleteConfirmVisible(false)}>
        <View style={m.overlay}>
          <View style={[m.sheet, { paddingBottom: Math.max(20, insets.bottom + 12) }]}>
            <View style={m.handle} />
            <Text style={m.topTitle}>Eliminar categoría</Text>
            <Text style={[m.label, { marginTop: 12 }]}>¿Seguro que quieres eliminar la categoría "{editingCategory?.label}"?</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 18 }}>
              <TouchableOpacity onPress={() => setDeleteConfirmVisible(false)}>
                <Text style={m.cancel}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => {
                setCategories(prev => prev.filter(c => c.id !== editingCategory.id));
                setSelectedCategories(prev => prev.filter(id => id !== editingCategory.id));
                setEditingCategory(null);
                setCategoryModalVisible(false);
                setDeleteConfirmVisible(false);
              }}>
                <Text style={[m.save, { marginLeft: 12 }]}>Eliminar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal de reasignación al eliminar categoría */}
      <Modal visible={reassignModalVisible} transparent animationType="slide" onRequestClose={() => setReassignModalVisible(false)}>
        <View style={m.overlay}>
          <View style={[m.sheet, { paddingBottom: Math.max(20, insets.bottom + 12) }]}>
            <View style={m.handle} />
            <View style={m.topBar}>
              <TouchableOpacity onPress={() => setReassignModalVisible(false)}>
                <Text style={m.cancel}>Cancelar</Text>
              </TouchableOpacity>
              <Text style={m.topTitle}>Reasignar tareas</Text>
              <TouchableOpacity onPress={async () => {
                if (!reassignTarget) return;
                const affected = tasks.filter(t => t.category === editingCategory.id);
                if (affected.length) {
                  await Promise.all(affected.map(t => editTask({ ...t, category: reassignTarget })));
                }
                setCategories(prev => prev.filter(c => c.id !== editingCategory.id));
                setSelectedCategories(prev => prev.filter(id => id !== editingCategory.id));
                setEditingCategory(null);
                setReassignTarget(null);
                setReassignModalVisible(false);
                setCategoryModalVisible(false);
              }} disabled={!reassignTarget}>
                <Text style={[m.save, !reassignTarget && m.saveDisabled]}>Confirmar</Text>
              </TouchableOpacity>
            </View>
            <Text style={m.label}>Selecciona la categoría destino</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={m.chipRow}>
              {categories.filter(c => c.id !== editingCategory?.id).map(c => (
                <TouchableOpacity key={c.id} style={[m.chip, reassignTarget === c.id && m.chipActive]} onPress={() => setReassignTarget(c.id)}>
                  <Text style={m.chipEmoji}>{c.emoji}</Text>
                  <Text style={[m.chipText, reassignTarget === c.id && m.chipTextActive]}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={[m.label, { marginTop: 18 }]}>Tareas afectadas: {tasks.filter(t => t.category === editingCategory?.id).length}</Text>
          </View>
        </View>
      </Modal>

      {/* Prompt local para categorías con tareas */}
      <Modal visible={reassignPromptVisible} transparent animationType="fade" onRequestClose={() => setReassignPromptVisible(false)}>
        <View style={m.overlay}>
          <View style={[m.sheet, { paddingBottom: Math.max(20, insets.bottom + 12) }]}>
            <View style={m.handle} />
            <Text style={m.topTitle}>Esta categoría tiene tareas</Text>
            <Text style={[m.label, { marginTop: 12 }]}>La categoría "{editingCategory?.label}" tiene {tasks.filter(t => t.category === editingCategory?.id).length} tarea(s). ¿Qué deseas hacer?</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 18 }}>
              <TouchableOpacity onPress={() => setReassignPromptVisible(false)}>
                <Text style={m.cancel}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => {
                setReassignPromptVisible(false);
                setReassignModalVisible(true);
              }}>
                <Text style={[m.save, { marginLeft: 12 }]}>Reasignar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ── Estilos pantalla ──────────────────────────────────
const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 10,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitleBlock: {
    paddingHorizontal: 18,
    marginBottom: 20,
  },
  pickBanner: { backgroundColor: colors.surfaceContainer, padding: 10, marginHorizontal: 16, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  headerSubtitle: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  categoriesRow: {
    marginBottom: 24,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.surfaceContainerHigh,
  },
  categoryAddBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surfaceContainerHigh,
    marginRight: 16,
  },
  categoryChipActive: {
    backgroundColor: colors.primary,
  },
  categoryEmoji: {
    fontSize: 16,
  },
  categoryLabel: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  categoryLabelActive: {
    color: colors.onPrimary,
    fontWeight: '600',
  },
  tasksWrapper: {
    paddingHorizontal: 16,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    marginTop: 16,
    marginBottom: 12,
  },
  categoryHeaderText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  empty: {
    alignItems: 'center',
    marginTop: 80,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 16,
    textAlign: 'center',
  },
});