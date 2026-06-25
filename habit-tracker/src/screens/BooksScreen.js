import React, { useState, useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  Modal, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useBooksContext } from '../context/BooksContext';
import { colors } from '../theme/colors';

// ── Constantes ────────────────────────────────────────
const STATUSES = [
  { id: 'leyendo',     label: 'Leyendo',     emoji: '📖', color: '#7F77DD' },
  { id: 'leido',       label: 'Leído',       emoji: '✅', color: '#5DCAA5' },
  { id: 'quiero_leer', label: 'Quiero leer', emoji: '🔖', color: '#EF9F27' },
];

const COLORS = ['#5DCAA5','#7F77DD','#EF9F27','#ED93B1','#378ADD','#AFA9EC','#639922','#D85A30'];

const FILTERS = ['Todos', 'Leyendo', 'Leídos', 'Quiero leer'];

// ── Estrellas ─────────────────────────────────────────
function StarRating({ value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <TouchableOpacity key={star} onPress={() => onChange?.(star)}>
          <Ionicons
            name={star <= value ? 'star' : 'star-outline'}
            size={28}
            color={star <= value ? '#EF9F27' : colors.textMuted}
          />
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ── Modal añadir/editar ───────────────────────────────
function BookModal({ visible, onClose, onSave, editingBook }) {
  const [title, setTitle]         = useState('');
  const [author, setAuthor]       = useState('');
  const [totalPages, setTotal]    = useState('');
  const [pagesRead, setRead]      = useState('');
  const [status, setStatus]       = useState('leyendo');
  const [rating, setRating]       = useState(0);
  const [review, setReview]       = useState('');
  const [color, setColor]         = useState('#7F77DD');

  React.useEffect(() => {
    if (visible) {
      setTitle(editingBook?.title ?? '');
      setAuthor(editingBook?.author ?? '');
      setTotal(editingBook?.totalPages?.toString() ?? '');
      setRead(editingBook?.pagesRead?.toString() ?? '0');
      setStatus(editingBook?.status ?? 'leyendo');
      setRating(editingBook?.rating ?? 0);
      setReview(editingBook?.review ?? '');
      setColor(editingBook?.color ?? '#7F77DD');
    }
  }, [visible]);

  const isValid = title.trim().length > 0;

  const handleSave = () => {
    if (!isValid) return;
    onSave({
      ...(editingBook ?? {}),
      title: title.trim(),
      author: author.trim(),
      totalPages: totalPages ? Number(totalPages) : null,
      pagesRead: Number(pagesRead) || 0,
      status,
      rating,
      review: review.trim(),
      color,
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={m.overlay}>
        <View style={m.sheet}>
          <View style={m.topBar}>
            <TouchableOpacity onPress={onClose}>
              <Text style={m.cancel}>Cancelar</Text>
            </TouchableOpacity>
            <Text style={m.topTitle}>{editingBook ? 'Editar libro' : 'Nuevo libro'}</Text>
            <TouchableOpacity onPress={handleSave} disabled={!isValid}>
              <Text style={[m.save, !isValid && m.saveDisabled]}>Guardar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Preview */}
            <View style={[m.preview, { backgroundColor: color }]}>
              <Text style={m.previewTitle} numberOfLines={2}>{title || 'Título del libro'}</Text>
              <Text style={m.previewAuthor}>{author || 'Autor'}</Text>
            </View>

            {/* Color */}
            <Text style={m.label}>Color de portada</Text>
            <View style={m.colorRow}>
              {COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[m.colorDot, { backgroundColor: c }, color === c && m.colorDotSelected]}
                  onPress={() => setColor(c)}
                />
              ))}
            </View>

            {/* Título */}
            <Text style={m.label}>Título *</Text>
            <TextInput
              style={m.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Ej: El nombre del viento"
              placeholderTextColor={colors.textMuted}
              maxLength={80}
            />

            {/* Autor */}
            <Text style={m.label}>Autor</Text>
            <TextInput
              style={m.input}
              value={author}
              onChangeText={setAuthor}
              placeholder="Ej: Patrick Rothfuss"
              placeholderTextColor={colors.textMuted}
              maxLength={60}
            />

            {/* Estado */}
            <Text style={m.label}>Estado</Text>
            <View style={m.statusRow}>
              {STATUSES.map((st) => (
                <TouchableOpacity
                  key={st.id}
                  style={[m.statusBtn, status === st.id && { backgroundColor: st.color }]}
                  onPress={() => setStatus(st.id)}
                >
                  <Text style={m.statusEmoji}>{st.emoji}</Text>
                  <Text style={[m.statusText, status === st.id && { color: '#fff' }]}>{st.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Páginas */}
            <Text style={m.label}>Páginas</Text>
            <View style={m.pagesRow}>
              <View style={{ flex: 1 }}>
                <Text style={m.pagesLabel}>Leídas</Text>
                <TextInput
                  style={m.input}
                  value={pagesRead}
                  onChangeText={setRead}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colors.textMuted}
                />
              </View>
              <Text style={m.pagesSep}>/</Text>
              <View style={{ flex: 1 }}>
                <Text style={m.pagesLabel}>Total</Text>
                <TextInput
                  style={m.input}
                  value={totalPages}
                  onChangeText={setTotal}
                  keyboardType="numeric"
                  placeholder="350"
                  placeholderTextColor={colors.textMuted}
                />
              </View>
            </View>

            {/* Puntuación */}
            <Text style={m.label}>Puntuación</Text>
            <StarRating value={rating} onChange={setRating} />

            {/* Reseña */}
            <Text style={m.label}>Reseña</Text>
            <TextInput
              style={[m.input, { height: 100, textAlignVertical: 'top' }]}
              value={review}
              onChangeText={setReview}
              placeholder="¿Qué te ha parecido?"
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={500}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ── Tarjeta de libro ──────────────────────────────────
function BookCard({ book, onEdit, onDelete }) {
  const [menuVisible, setMenuVisible] = useState(false);
  const status = STATUSES.find(s => s.id === book.status) ?? STATUSES[0];
  const pct = book.totalPages
    ? Math.min(100, Math.round((book.pagesRead / book.totalPages) * 100))
    : null;

  return (
    <>
      <TouchableOpacity
        style={s.bookCard}
        onLongPress={() => setMenuVisible(true)}
        onPress={onEdit}
        delayLongPress={400}
        activeOpacity={0.8}
      >
        {/* Portada */}
        <View style={[s.cover, { backgroundColor: book.color ?? '#7F77DD' }]}>
          <Text style={s.coverInitial}>{book.title?.[0] ?? '?'}</Text>
        </View>

        {/* Info */}
        <View style={{ flex: 1 }}>
          <Text style={s.bookTitle} numberOfLines={2}>{book.title}</Text>
          {book.author ? <Text style={s.bookAuthor}>{book.author}</Text> : null}

          {/* Estado */}
          <View style={[s.statusBadge, { backgroundColor: status.color + '22' }]}>
            <Text style={[s.statusBadgeText, { color: status.color }]}>{status.emoji} {status.label}</Text>
          </View>

          {/* Progreso páginas */}
          {pct !== null && (
            <View style={s.progressRow}>
              <View style={s.progressBg}>
                <View style={[s.progressFill, { width: `${pct}%`, backgroundColor: status.color }]} />
              </View>
              <Text style={s.progressPct}>{pct}%</Text>
            </View>
          )}

          {/* Estrellas */}
          {book.rating > 0 && (
            <View style={{ flexDirection: 'row', gap: 2, marginTop: 4 }}>
              {[1,2,3,4,5].map(star => (
                <Ionicons
                  key={star}
                  name={star <= book.rating ? 'star' : 'star-outline'}
                  size={12}
                  color={star <= book.rating ? '#EF9F27' : colors.textMuted}
                />
              ))}
            </View>
          )}
        </View>
      </TouchableOpacity>

      {/* Menú contextual */}
      <Modal visible={menuVisible} transparent animationType="fade" onRequestClose={() => setMenuVisible(false)}>
        <TouchableOpacity style={s.menuOverlay} activeOpacity={1} onPress={() => setMenuVisible(false)}>
          <View style={s.menu}>
            <View style={s.menuHeader}>
              <Text style={s.menuTitle} numberOfLines={1}>{book.title}</Text>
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
export default function BooksScreen() {
  const navigation = useNavigation();
  const { books, addBook, editBook, deleteBook } = useBooksContext();
  const [filter, setFilter]             = useState('Todos');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingBook, setEditingBook]   = useState(null);

  const filtered = useMemo(() => {
    if (filter === 'Leyendo')      return books.filter(b => b.status === 'leyendo');
    if (filter === 'Leídos')       return books.filter(b => b.status === 'leido');
    if (filter === 'Quiero leer')  return books.filter(b => b.status === 'quiero_leer');
    return books;
  }, [books, filter]);

  const reading = books.filter(b => b.status === 'leyendo');
  const readCount = books.filter(b => b.status === 'leido').length;

  const handleSave = (book) => {
    if (editingBook) editBook(book);
    else addBook(book);
    setEditingBook(null);
  };

  return (
    <SafeAreaView style={s.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.title}>Lectura</Text>
          <Text style={s.subtitle}>{readCount} libro{readCount !== 1 ? 's' : ''} leído{readCount !== 1 ? 's' : ''}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TouchableOpacity
            onPress={() => navigation.navigate('Settings')}
            style={{ padding: 8 }}
          >
            <Ionicons name="settings-outline" size={22} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={s.addBtn}
            onPress={() => { setEditingBook(null); setModalVisible(true); }}
          >
            <Ionicons name="add" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Leyendo ahora */}
      {reading.length > 0 && (
        <View style={s.readingNowSection}>
          <Text style={s.readingNowTitle}>📖 Leyendo ahora</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {reading.map((book) => {
              const pct = book.totalPages
                ? Math.min(100, Math.round((book.pagesRead / book.totalPages) * 100))
                : null;
              return (
                <TouchableOpacity
                  key={book.id}
                  style={s.readingCard}
                  onPress={() => { setEditingBook(book); setModalVisible(true); }}
                >
                  <View style={[s.readingCover, { backgroundColor: book.color }]}>
                    <Text style={s.readingCoverText}>{book.title?.[0]}</Text>
                  </View>
                  <Text style={s.readingCardTitle} numberOfLines={2}>{book.title}</Text>
                  {pct !== null && (
                    <>
                      <View style={s.readingProgressBg}>
                        <View style={[s.readingProgressFill, { width: `${pct}%` }]} />
                      </View>
                      <Text style={s.readingPct}>{pct}%</Text>
                    </>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Filtros */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filtersRow} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f}
            style={[s.filterChip, filter === f && s.filterChipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[s.filterText, filter === f && s.filterTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Lista */}
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        {filtered.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyEmoji}>📚</Text>
            <Text style={s.emptyText}>No hay libros aquí todavía.</Text>
          </View>
        ) : (
          filtered.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onEdit={() => { setEditingBook(book); setModalVisible(true); }}
              onDelete={() => deleteBook(book.id)}
            />
          ))
        )}
      </ScrollView>

      <BookModal
        visible={modalVisible}
        onClose={() => { setModalVisible(false); setEditingBook(null); }}
        onSave={handleSave}
        editingBook={editingBook}
      />
    </SafeAreaView>
  );
}

// ── Estilos ───────────────────────────────────────────
const s = StyleSheet.create({
  container:          { flex: 1, backgroundColor: colors.background },
  header:             { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  title:              { color: colors.text, fontSize: 28, fontWeight: 'bold' },
  subtitle:           { color: colors.textMuted, fontSize: 13 },
  addBtn:             { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.purple, justifyContent: 'center', alignItems: 'center' },

  readingNowSection:  { paddingLeft: 16, marginBottom: 12 },
  readingNowTitle:    { color: colors.text, fontSize: 15, fontWeight: '600', marginBottom: 10 },
  readingCard:        { width: 110, backgroundColor: colors.card, borderRadius: 14, padding: 10, alignItems: 'center' },
  readingCover:       { width: 70, height: 100, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  readingCoverText:   { fontSize: 32, color: '#fff', fontWeight: 'bold' },
  readingCardTitle:   { color: colors.text, fontSize: 11, textAlign: 'center', marginBottom: 6 },
  readingProgressBg:  { width: '100%', height: 4, backgroundColor: colors.background, borderRadius: 2, overflow: 'hidden' },
  readingProgressFill:{ height: '100%', backgroundColor: colors.purple, borderRadius: 2 },
  readingPct:         { color: colors.textMuted, fontSize: 10, marginTop: 3 },

  filtersRow:         { marginBottom: 8 },
  filterChip:         { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.card },
  filterChipActive:   { backgroundColor: colors.purple },
  filterText:         { color: colors.textMuted, fontSize: 13 },
  filterTextActive:   { color: '#fff', fontWeight: '600' },

  bookCard:           { flexDirection: 'row', gap: 12, backgroundColor: colors.card, borderRadius: 14, padding: 12, marginBottom: 10 },
  cover:              { width: 56, height: 80, borderRadius: 8, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  coverInitial:       { fontSize: 24, color: '#fff', fontWeight: 'bold' },
  bookTitle:          { color: colors.text, fontSize: 15, fontWeight: '600', marginBottom: 2 },
  bookAuthor:         { color: colors.textMuted, fontSize: 12, marginBottom: 6 },
  statusBadge:        { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, marginBottom: 6 },
  statusBadgeText:    { fontSize: 11, fontWeight: '600' },
  progressRow:        { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progressBg:         { flex: 1, height: 4, backgroundColor: colors.background, borderRadius: 2, overflow: 'hidden' },
  progressFill:       { height: '100%', borderRadius: 2 },
  progressPct:        { color: colors.textMuted, fontSize: 11, width: 30 },

  menuOverlay:        { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  menu:               { backgroundColor: colors.card, borderRadius: 20, width: 280, overflow: 'hidden' },
  menuHeader:         { padding: 16, borderBottomWidth: 1, borderBottomColor: colors.background },
  menuTitle:          { color: colors.text, fontSize: 16, fontWeight: '600' },
  menuItem:           { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  menuItemText:       { color: colors.text, fontSize: 16 },
  menuDivider:        { height: 1, backgroundColor: colors.background, marginHorizontal: 16 },

  empty:              { alignItems: 'center', marginTop: 60 },
  emptyEmoji:         { fontSize: 40, marginBottom: 12 },
  emptyText:          { color: colors.textMuted, fontSize: 15, textAlign: 'center' },
});

// ── Estilos modal ─────────────────────────────────────
const m = StyleSheet.create({
  overlay:        { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet:          { backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, paddingBottom: 40, maxHeight: '90%' },
  topBar:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  cancel:         { color: colors.textMuted, fontSize: 16 },
  topTitle:       { color: colors.text, fontSize: 17, fontWeight: '600' },
  save:           { color: colors.purple, fontSize: 16, fontWeight: '600' },
  saveDisabled:   { opacity: 0.3 },
  preview:        { height: 120, borderRadius: 16, justifyContent: 'flex-end', padding: 16, marginBottom: 8 },
  previewTitle:   { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  previewAuthor:  { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 2 },
  label:          { color: colors.textMuted, fontSize: 13, marginBottom: 8, marginTop: 14 },
  input:          { backgroundColor: colors.card, color: colors.text, borderRadius: 12, padding: 14, fontSize: 15 },
  colorRow:       { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colorDot:       { width: 36, height: 36, borderRadius: 18 },
  colorDotSelected: { borderWidth: 3, borderColor: '#fff' },
  statusRow:      { flexDirection: 'row', gap: 8 },
  statusBtn:      { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, backgroundColor: colors.card, gap: 4 },
  statusEmoji:    { fontSize: 18 },
  statusText:     { color: colors.textMuted, fontSize: 11 },
  pagesRow:       { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  pagesLabel:     { color: colors.textMuted, fontSize: 12, marginBottom: 6 },
  pagesSep:       { color: colors.textMuted, fontSize: 20, paddingBottom: 14 },
});