import React, { useState, useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  Modal, StyleSheet, Switch, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTasksContext } from '../context/TasksContext';
import { colors } from '../theme/colors';
import { useSettings } from '../context/SettingsContext';
import { getText } from '../utils/i18n';

const INITIAL_CATEGORIES = [
  { id: 'personal', label: 'Personal', emoji: '👤' },
  { id: 'trabajo',  label: 'Trabajo',  emoji: '💼' },
  { id: 'casa',     label: 'Casa',     emoji: '🏠' },
  { id: 'salud',    label: 'Salud',    emoji: '❤️' },
  { id: 'otro',     label: 'Otro',     emoji: '📌' },
];

const PRIORITIES = [
  { id: 'alta',  label: 'Alta',  color: '#E8677A' },
  { id: 'media', label: 'Media', color: '#EF9F27' },
  { id: 'baja',  label: 'Baja',  color: '#5DCAA5' },
];

const FILTERS = ['Todas', 'Hoy', 'Pendientes', 'Completadas'];

const fmt = (d) => d.toISOString().split('T')[0];
const todayKey = fmt(new Date());

const isToday = (dateStr) => dateStr === todayKey;
const isOverdue = (dateStr) => dateStr && dateStr < todayKey;

// ── Modal añadir/editar ───────────────────────────────
function TaskModal({ visible, onClose, onSave, editingTask, categories }) {
  const { settings } = useSettings();
  const t = (key) => getText(key, settings.language);
  const [title, setTitle]       = useState(editingTask?.title ?? '');
  const [category, setCategory] = useState(editingTask?.category ?? 'personal');
  const [priority, setPriority] = useState(editingTask?.priority ?? 'media');
  const [hasDate, setHasDate]   = useState(!!editingTask?.dueDate);
  const [dueDate, setDueDate]   = useState(editingTask?.dueDate ?? todayKey);

  const isValid = title.trim().length > 0;

  const handleSave = () => {
    if (!isValid) return;
    onSave({
      ...(editingTask ?? {}),
      title: title.trim(),
      category,
      priority,
      dueDate: hasDate ? dueDate : null,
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
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={m.overlay}>
        <View style={m.sheet}>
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
        </View>
      </View>
    </Modal>
  );
}

// ── Tarjeta de tarea ──────────────────────────────────
function TaskCard({ task, onToggle, onEdit, onDelete, categories, onPickStart }) {
  const [menuVisible, setMenuVisible] = useState(false);
  const cat  = (categories || INITIAL_CATEGORIES).find(c => c.id === task.category) ?? (categories || INITIAL_CATEGORIES)[0];
  const prio = PRIORITIES.find(p => p.id === task.priority) ?? PRIORITIES[1];
  const overdue = !task.completed && isOverdue(task.dueDate);

  return (
    <>
      <TouchableOpacity
        style={[s.taskCard, task.completed && s.taskCardDone]}
        onLongPress={() => {
          if (onPickStart) onPickStart(task);
        }}
        delayLongPress={400}
        activeOpacity={0.9}
      >
        <View style={[s.prioBar, { backgroundColor: prio.color }]} />

        <TouchableOpacity style={s.checkbox} onPress={onToggle}>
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
          </View>
        </View>
        <TouchableOpacity style={s.taskMenuBtn} onPress={() => setMenuVisible(true)}>
          <Ionicons name="ellipsis-vertical" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      </TouchableOpacity>

      {/* Menú contextual */}
      <Modal visible={menuVisible} transparent animationType="fade" onRequestClose={() => setMenuVisible(false)}>
        <TouchableOpacity style={s.menuOverlay} activeOpacity={1} onPress={() => setMenuVisible(false)}>
          <View style={s.menu}>
            <View style={s.menuHeader}>
              <Text style={s.menuTitle} numberOfLines={1}>{task.title}</Text>
            </View>
            <TouchableOpacity style={s.menuItem} onPress={() => { setMenuVisible(false); onEdit(); }}>
              <Ionicons name="pencil-outline" size={20} color={colors.text} />
              <Text style={s.menuItemText}>Editar</Text>
            </TouchableOpacity>
            <View style={s.menuDivider} />
            <TouchableOpacity style={s.menuItem} onPress={() => { setMenuVisible(false); onDelete(); }}>
              <Ionicons name="trash-outline" size={20} color="#E8677A" />
              <Text style={[s.menuItemText, { color: '#E8677A' }]}>Eliminar</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

// ── Pantalla principal ────────────────────────────────
export default function TasksScreen() {
  const navigation = useNavigation();
  const { tasks, addTask, toggleTask, editTask, deleteTask } = useTasksContext();
  const { settings } = useSettings();
  const t = (key) => getText(key, settings.language);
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

  return (
    <SafeAreaView style={s.container} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Header principal */}
        <View style={s.headerBlock}>
          <View>
            <Text style={s.headerTitle}>{t('organizeDay')}</Text>
            <Text style={s.headerSubtitle}>{t('focusTasks')}</Text>
          </View>
          <TouchableOpacity 
            style={s.headerIcon}
            onPress={() => navigation.navigate('Settings')}
          >
            <Ionicons name="settings-outline" size={24} color={colors.text} />
          </TouchableOpacity>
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
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[s.categoryChip, selectedCategories.includes(cat.id) && s.categoryChipActive, pickedTaskId && s.potentialDrop && s.potentialDrop === cat.id ? s.categoryChipDrop : null]}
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
                      categories={categories}
                      onEdit={() => { setEditingTask(task); setModalVisible(true); }}
                      onDelete={() => deleteTask(task.id)}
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

      {/* Modal de tarea */}
      <TaskModal
        visible={modalVisible}
        onClose={() => { setModalVisible(false); setEditingTask(null); }}
        onSave={handleSave}
        editingTask={editingTask}
        categories={categories}
      />

      {/* Modal de crear categoría */}
      <Modal visible={categoryModalVisible} transparent animationType="fade" onRequestClose={() => setCategoryModalVisible(false)}>
        <View style={m.overlay}>
          <View style={m.sheet}>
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
          <View style={m.sheet}>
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
      <Modal visible={reassignModalVisible} transparent animationType="fade" onRequestClose={() => setReassignModalVisible(false)}>
        <View style={m.overlay}>
          <View style={m.sheet}>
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
          <View style={m.sheet}>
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
  headerBlock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 20,
  },
  pickBanner: { backgroundColor: colors.surfaceContainer, padding: 10, marginHorizontal: 16, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  headerTitle: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 6,
  },
  headerSubtitle: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  headerIcon: {
    padding: 8,
    marginRight: -8,
    marginTop: -8,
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
  categoryChipDrop: { borderWidth: 2, borderColor: colors.purple },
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
  menuOverlay: {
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
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceContainerHigh,
  },
  menuTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '600',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
  },
  menuItemText: {
    color: colors.text,
    fontSize: 16,
  },
  menuDivider: {
    height: 1,
    backgroundColor: colors.surfaceContainerHigh,
    marginHorizontal: 16,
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

// ── Estilos modal ─────────────────────────────────────
const m = StyleSheet.create({
  overlay:      { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  sheet:        { width: '90%', backgroundColor: colors.background, borderRadius: 16, padding: 18, paddingBottom: 20 },
  topBar:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  cancel:       { color: colors.textMuted, fontSize: 16 },
  topTitle:     { color: colors.text, fontSize: 17, fontWeight: '600' },
  save:         { color: colors.purple, fontSize: 16, fontWeight: '600' },
  saveDisabled: { opacity: 0.3 },
  label:        { color: colors.textMuted, fontSize: 13, marginBottom: 8, marginTop: 14 },
  input:        { backgroundColor: colors.card, color: colors.text, borderRadius: 12, padding: 14, fontSize: 15 },
  chipRow:      { marginBottom: 4 },
  chip:         { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.card, marginRight: 8 },
  chipActive:   { backgroundColor: colors.purple },
  chipEmoji:    { fontSize: 14 },
  chipText:     { color: colors.textMuted, fontSize: 13 },
  chipTextActive: { color: '#fff' },
  priorityRow:  { flexDirection: 'row', gap: 8 },
  priorityBtn:  { flex: 1, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.card, alignItems: 'center' },
  priorityText: { color: colors.textMuted, fontSize: 14 },
  dateRow:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    emojiRow:     { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    emojiBtn:     { width: 44, height: 44, borderRadius: 10, backgroundColor: colors.card, justifyContent: 'center', alignItems: 'center', margin: 6 },
    emojiBtnActive: { backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.primary },
    emoji:        { fontSize: 28 },
    emojiSmall:   { fontSize: 20 },
    deleteBtn:    { flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingVertical: 10 },
    deleteText:   { color: '#E8677A', marginLeft: 8, fontWeight: '600' },
});