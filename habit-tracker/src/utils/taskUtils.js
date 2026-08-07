import { StyleSheet } from 'react-native';
import { colors } from '../theme/colors';

// ── Datos y constantes ────────────────────────────────
export const INITIAL_CATEGORIES = [
  { id: 'personal', label: 'Personal', emoji: '👤' },
  { id: 'trabajo',  label: 'Trabajo',  emoji: '💼' },
  { id: 'casa',     label: 'Casa',     emoji: '🏠' },
  { id: 'salud',    label: 'Salud',    emoji: '❤️' },
  { id: 'otro',     label: 'Otro',     emoji: '📌' },
];

export const PRIORITIES = [
  { id: 'alta',  label: 'Alta',  color: '#E8677A' },
  { id: 'media', label: 'Media', color: '#EF9F27' },
  { id: 'baja',  label: 'Baja',  color: '#5DCAA5' },
];

export const FILTERS = ['Todas', 'Hoy', 'Pendientes', 'Completadas'];

// ── Helpers de fecha ──────────────────────────────────
export const fmt = (d) => d.toISOString().split('T')[0];
export const todayKey = fmt(new Date());
export const isToday = (dateStr) => dateStr === todayKey;
export const isOverdue = (dateStr) => dateStr && dateStr < todayKey;

// ── Estilos compartidos de hoja inferior ──────────────
// Usados por TaskModal y por los modales de categoría (crear/editar/eliminar/
// reasignar) en TasksScreen, para que todos los "sheets" se vean consistentes:
// anclados abajo, grandes, con tirador arriba — estilo app de notas.
export const sheetStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    maxHeight: '92%',
    backgroundColor: colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.surfaceContainerHigh,
    alignSelf: 'center',
    marginBottom: 16,
  },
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
  noteInput:    { height: 70, textAlignVertical: 'top', paddingTop: 12 },
  subtasksList: { backgroundColor: colors.card, borderRadius: 12, overflow: 'hidden' },
  subtaskRow:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, paddingHorizontal: 14 },
  subtaskRowDivider: { borderTopWidth: 1, borderTopColor: colors.background },
  subtaskRowText: { color: colors.text, fontSize: 14, flex: 1, marginRight: 8 },
  addSubtaskRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 6 },
  addSubtaskBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  emojiRow:     { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  emojiBtn:     { width: 44, height: 44, borderRadius: 10, backgroundColor: colors.card, justifyContent: 'center', alignItems: 'center', margin: 6 },
  emojiBtnActive: { backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.primary },
  emojiSmall:   { fontSize: 20 },
  deleteBtn:    { flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingVertical: 10 },
  deleteText:   { color: '#E8677A', marginLeft: 8, fontWeight: '600' },
});