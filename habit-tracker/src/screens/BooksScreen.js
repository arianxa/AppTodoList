import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useBooksContext } from '../context/BooksContext';
import { colors } from '../theme/colors';
import { FILTERS } from '../constants/books';
import { useSettings } from '../context/SettingsContext';
import { getText } from '../utils/i18n';
import BookCover from '../components/books/BookCover';
import BookModal from '../components/books/BookModal';
import BookMenu from '../components/books/BookMenu';

export default function BooksScreen() {

  const navigation = useNavigation();
  const { books, addBook, editBook, deleteBook } = useBooksContext();
  const { settings } = useSettings();
  const t = (key) => getText(key, settings.language);
  const [filter, setFilter]             = useState('Todos');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingBook, setEditingBook]   = useState(null);
  const [menuBook, setMenuBook]         = useState(null);

  // ── Orden correcto: primero calculamos lo base, luego lo derivado ──
  const reading    = books.filter(b => b.status === 'leyendo');
  const readCount  = books.filter(b => b.status === 'leido').length;
  const porLeerCount = books.filter(b => b.status === 'quiero_leer').length;
  const totalCount   = books.length;
  const leyendoCount = reading.length;
  const leidoCount    = readCount;

  const filtered = useMemo(() => {
    switch (filter) {
      case 'Leyendo':   return books.filter(b => b.status === 'leyendo');
      case 'Por leer':  return books.filter(b => b.status === 'quiero_leer');
      case 'Leídos':    return books.filter(b => b.status === 'leido');
      case 'Favoritos': return books.filter(b => b.favorite === true);
      default:          return books;
    }
  }, [books, filter]);

  const handleSave = (book) => {
    if (editingBook) editBook(book);
    else addBook(book);
    setEditingBook(null);
  };

  const currentlyReading = reading[0];
  const currentPct = currentlyReading?.totalPages
    ? Math.min(100, Math.round((currentlyReading.pagesRead / currentlyReading.totalPages) * 100))
    : null;

  return (
    <SafeAreaView style={s.container} edges={['top', 'left', 'right']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>{t('myLibrary')}</Text>
       <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={s.settingsBtn}>
          <Ionicons name="settings-outline" size={20} color={colors.textMuted} />
        </TouchableOpacity>
        </View>

        {/* Resumen de stats */}
        <View style={s.statsRow}>
          <View style={s.statItem}>
            <Text style={s.statNumber}>{totalCount}</Text>
            <Text style={s.statLabel}>Total</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text style={[s.statNumber, { color: colors.primary }]}>{leyendoCount}</Text>
            <Text style={s.statLabel}>Leyendo</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text style={[s.statNumber, { color: '#5DCAA5' }]}>{leidoCount}</Text>
            <Text style={s.statLabel}>Leídos</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text style={[s.statNumber, { color: '#EF9F27' }]}>{porLeerCount}</Text>
            <Text style={s.statLabel}>Por leer</Text>
          </View>
        </View>

        {/* Libro actual */}
        {currentlyReading ? (
          <TouchableOpacity
            style={s.featuredCard}
            onPress={() => { setEditingBook(currentlyReading); setModalVisible(true); }}
            activeOpacity={0.9}
          >
            <View style={s.featuredLeft}>
              <Text style={s.featuredLabel}>LEYENDO AHORA</Text>
              <Text style={s.featuredTitle} numberOfLines={2}>{currentlyReading.title}</Text>
              {currentlyReading.author ? <Text style={s.featuredAuthor}>{currentlyReading.author}</Text> : null}
              {currentPct !== null && (
                <View style={{ marginTop: 10 }}>
                  <View style={s.featuredProgressBg}>
                    <View style={[s.featuredProgressFill, { width: `${currentPct}%` }]} />
                  </View>
                  <Text style={s.featuredPct}>Progreso de lectura · {currentPct}%</Text>
                </View>
              )}
              <TouchableOpacity style={s.continueBtn} onPress={() => { setEditingBook(currentlyReading); setModalVisible(true); }}>
                <Text style={s.continueBtnText}>✏️ Actualizar progreso</Text>
              </TouchableOpacity>
            </View>
            <BookCover book={currentlyReading} width={90} height={130} borderRadius={10} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={s.emptyFeatured} onPress={() => { setEditingBook(null); setModalVisible(true); }}>
            <Text style={s.emptyFeaturedEmoji}>📚</Text>
            <Text style={s.emptyFeaturedText}>¿Qué estás leyendo?</Text>
            <Text style={s.emptyFeaturedSub}>Añade tu libro actual</Text>
          </TouchableOpacity>
        )}

        {/* Filtros */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filtersRow} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
          {FILTERS.map(f => (
            <TouchableOpacity key={f} style={[s.filterChip, filter === f && s.filterChipActive]} onPress={() => setFilter(f)}>
              <Text style={[s.filterText, filter === f && s.filterChipActiveText]}>{f}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Colección grid */}
        <View style={s.collectionHeader}>
          <Text style={s.collectionTitle}>Tu colección</Text>
          <Text style={s.collectionCount}>{filtered.length} libros</Text>
        </View>

        {filtered.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyEmoji}>
              {filter === 'Favoritos' ? '❤️' : filter === 'Por leer' ? '🔖' : '📖'}
            </Text>
            <Text style={s.emptyText}>
              {filter === 'Favoritos' ? 'Aún no tienes favoritos.' : filter === 'Por leer' ? 'Tu lista de deseos está vacía.' : 'No hay libros aquí todavía.'}
            </Text>
          </View>
        ) : (
          <View style={s.grid}>
            {filtered.map(book => {
              const pct = book.totalPages
                ? Math.min(100, Math.round((book.pagesRead / book.totalPages) * 100))
                : null;
              return (
                <TouchableOpacity
                  key={book.id}
                  style={s.gridItem}
                  onPress={() => { setEditingBook(book); setModalVisible(true); }}
                  onLongPress={() => setMenuBook(book)}
                  delayLongPress={400}
                  activeOpacity={0.85}
                >
                  <View style={{ position: 'relative' }}>
                    <BookCover book={book} width="100%" height={130} borderRadius={12} />
                    {book.favorite && (
                      <View style={s.favBadge}>
                        <Ionicons name="heart" size={12} color="#fff" />
                      </View>
                    )}
                  </View>
                  <Text style={s.gridTitle} numberOfLines={2}>{book.title}</Text>
                  <Text style={s.gridAuthor} numberOfLines={1}>{book.author}</Text>
                  {pct !== null && (
                    <View style={s.gridProgressBg}>
                      <View style={[s.gridProgressFill, { width: `${pct}%` }]} />
                    </View>
                  )}
                  {book.rating > 0 && (
                    <View style={{ flexDirection: 'row', gap: 1, marginTop: 3 }}>
                      {[1, 2, 3, 4, 5].map(star => (
                        <Ionicons key={star} name={star <= book.rating ? 'star' : 'star-outline'} size={10} color={star <= book.rating ? '#EF9F27' : colors.outlineVariant} />
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Racha */}
        {readCount > 0 && (
          <View style={s.streakCard}>
            <View>
              <Text style={s.streakTitle}>Racha de lectura</Text>
              <Text style={s.streakSub}>Llevas {readCount} libro{readCount !== 1 ? 's' : ''} completado{readCount !== 1 ? 's' : ''}.</Text>
              <Text style={s.streakSub}>¡Sigue así! 🌿</Text>
            </View>
            <View style={s.streakCircle}>
              <Text style={s.streakNum}>{readCount}</Text>
              <Text style={s.streakUnit}>libros</Text>
            </View>
          </View>
        )}

      </ScrollView>

      {/* FAB - siempre visible, sin importar el scroll */}
      <TouchableOpacity
        style={s.fab}
        onPress={() => { setEditingBook(null); setModalVisible(true); }}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color={colors.onPrimary} />
      </TouchableOpacity>

      <BookModal
        visible={modalVisible}
        onClose={() => { setModalVisible(false); setEditingBook(null); }}
        onSave={handleSave}
        onDelete={deleteBook}
        editingBook={editingBook}
      />
      <BookMenu
        book={menuBook}
        visible={!!menuBook}
        onClose={() => setMenuBook(null)}
        onEdit={() => { setEditingBook(menuBook); setModalVisible(true); }}
        onDelete={() => deleteBook(menuBook.id)}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container:            { flex: 1, backgroundColor: colors.background },
  header:               { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  backBtn:              { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
  headerTitle:          { color: colors.text, fontSize: 18, fontWeight: '600' },
  addBtn:               { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },

  statsRow:             { flexDirection: 'row', marginHorizontal: 20, marginBottom: 20, backgroundColor: colors.surfaceContainer, borderRadius: 16, paddingVertical: 14 },
  statItem:             { flex: 1, alignItems: 'center' },
  statNumber:           { fontSize: 18, fontWeight: '700', color: colors.text },
  statLabel:            { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  statDivider:          { width: 1, backgroundColor: colors.outlineVariant },

  featuredCard:         { marginHorizontal: 20, marginBottom: 20, backgroundColor: colors.surfaceContainer, borderRadius: 20, padding: 20, flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  featuredLeft:         { flex: 1 },
  featuredLabel:        { fontSize: 10, color: colors.textMuted, marginBottom: 6, letterSpacing: 1 },
  featuredTitle:        { fontSize: 18, fontWeight: '700', color: colors.text, lineHeight: 24, marginBottom: 4 },
  featuredAuthor:       { fontSize: 13, color: colors.textMuted, marginBottom: 8 },
  featuredProgressBg:   { height: 5, backgroundColor: colors.surfaceContainerHigh, borderRadius: 3, overflow: 'hidden', marginBottom: 4 },
  featuredProgressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 3 },
  featuredPct:          { fontSize: 11, color: colors.textMuted },
  continueBtn:          { marginTop: 10, backgroundColor: colors.primaryFixed, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, alignSelf: 'flex-start' },
  continueBtnText:      { fontSize: 12, color: colors.primary, fontWeight: '600' },

  emptyFeatured:        { marginHorizontal: 20, marginBottom: 20, backgroundColor: colors.surfaceContainer, borderRadius: 20, padding: 28, alignItems: 'center' },
  emptyFeaturedEmoji:   { fontSize: 36, marginBottom: 8 },
  emptyFeaturedText:    { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 4 },
  emptyFeaturedSub:     { fontSize: 13, color: colors.textMuted },

  filtersRow:           { marginBottom: 16 },
  filterChip:           { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.surfaceContainer },
  filterChipActive:     { backgroundColor: colors.primary },
  filterText:           { color: colors.textMuted, fontSize: 13 },
  filterChipActiveText: { color: colors.onPrimary, fontWeight: '600' },

  collectionHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 12 },
  collectionTitle:      { fontSize: 17, fontWeight: '600', color: colors.text },
  collectionCount:      { fontSize: 12, color: colors.textMuted },

  grid:                 { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, gap: 12 },
  gridItem:             { width: '47%' },
  gridTitle:            { fontSize: 12, fontWeight: '600', color: colors.text, marginTop: 6, lineHeight: 16 },
  gridAuthor:           { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  gridProgressBg:       { height: 3, backgroundColor: colors.surfaceContainerHigh, borderRadius: 2, overflow: 'hidden', marginTop: 4 },
  gridProgressFill:     { height: '100%', backgroundColor: colors.primary, borderRadius: 2 },

  favBadge:             { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: '#E8677A', alignItems: 'center', justifyContent: 'center' },

  streakCard:           { marginHorizontal: 20, marginTop: 20, backgroundColor: colors.primaryFixed, borderRadius: 20, padding: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  streakTitle:          { fontSize: 15, fontWeight: '600', color: colors.primary, marginBottom: 4 },
  streakSub:            { fontSize: 12, color: colors.textMuted, lineHeight: 18 },
  streakCircle:         { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  streakNum:            { fontSize: 20, fontWeight: '700', color: colors.onPrimary },
  streakUnit:           { fontSize: 9, color: colors.onPrimary, opacity: 0.8 },

  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },

  empty:                { alignItems: 'center', marginTop: 40, paddingHorizontal: 20 },
  emptyEmoji:           { fontSize: 40, marginBottom: 12 },
  emptyText:            { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
});