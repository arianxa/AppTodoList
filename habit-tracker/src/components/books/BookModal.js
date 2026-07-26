import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  Modal, StyleSheet, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { colors } from '../../theme/colors';
import { STATUSES, COVER_COLORS, GOOGLE_BOOKS_API_KEY } from '../../constants/books';
import BookCover from './BookCover';
import StarRating from './StarRating';
import { useRef } from 'react';


export default function BookModal({ visible, onClose, onSave, onDelete, editingBook }) {
  const { settings } = useSettings();
  const t = (key) => getText(key, settings.language);
  const [title, setTitle]         = useState('');
  const [author, setAuthor]       = useState('');
  const [totalPages, setTotal]    = useState('');
  const [pagesRead, setRead]      = useState('');
  const [status, setStatus]       = useState('leyendo');
  const [rating, setRating]       = useState(0);
  const [review, setReview]       = useState('');
  const [color, setColor]         = useState('#8A9A84');
  const [coverUrl, setCoverUrl]   = useState(null);
  const [favorite, setFavorite]   = useState(false);
  const [bookOptions, setBookOptions] = useState([]);
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    if (visible) {
      setTitle(editingBook?.title ?? '');
      setAuthor(editingBook?.author ?? '');
      setTotal(editingBook?.totalPages?.toString() ?? '');
      setRead(editingBook?.pagesRead?.toString() ?? '0');
      setStatus(editingBook?.status ?? 'leyendo');
      setRating(editingBook?.rating ?? 0);
      setReview(editingBook?.review ?? '');
      setColor(editingBook?.color ?? '#8A9A84');
      setCoverUrl(editingBook?.coverUrl ?? null);
      setFavorite(editingBook?.favorite ?? false);
      setBookOptions([]);
      setConfirmDeleteVisible(false);
    }
  }, [visible]);

  const isValid = title.trim().length > 0;



  const handlePickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      alert('¡Necesitas dar permisos para acceder a tus fotos!');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [2, 3],
      quality: 0.7,
    });
    if (!result.canceled) {
      setCoverUrl(result.assets[0].uri);
      setBookOptions([]);
    }
  };

  const handleSave = () => {
    if (!isValid) return;
    onSave({
      ...(editingBook ?? {}),
      title: title.trim(),
      author: author.trim(),
      totalPages: totalPages ? Number(totalPages) : null,
      pagesRead: Number(pagesRead) || 0,
      status, rating,
      review: review.trim(),
      color, coverUrl, favorite,
    });
    onClose();
  };

  const handleDelete = () => {
    if (!editingBook?.id) return;
    setConfirmDeleteVisible(true);
  };

  const confirmDelete = () => {
    onDelete(editingBook.id);
    setConfirmDeleteVisible(false);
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
            <View style={{ alignItems: 'center', marginBottom: 12 }}>
              <BookCover book={{ title, author, color, coverUrl }} width={90} height={130} borderRadius={12} />

              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              
                <TouchableOpacity style={[m.searchCoverBtn, { backgroundColor: colors.surfaceContainerHigh }]} onPress={handlePickImage}>
                  <Text style={[m.searchCoverText, { color: colors.text }]}>🖼️ Subir foto</Text>
                </TouchableOpacity>
              </View>
{/* 
              {bookOptions.length > 0 && (
                <View style={{ marginTop: 16, width: '100%', paddingHorizontal: 4 }}>
                  <Text style={[m.label, { marginTop: 0, marginBottom: 8, textAlign: 'center' }]}>
                    ¿No es la correcta? Selecciona otra edición:
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 4 }}>
                    {bookOptions.map((item, index) => {
                      const info = item.volumeInfo;
                      const thumb = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail;
                      const secureThumb = thumb ? thumb.replace(/^http:\/\//i, 'https://') : null;
                      const isSelected = coverUrl === secureThumb;
                      return (
                        <TouchableOpacity
                          key={item.id || index}
                          activeOpacity={0.8}
                          onPress={() => {
                            if (info.title) setTitle(info.title);
                            if (info.authors) setAuthor(info.authors.join(', '));
                            if (info.pageCount) setTotal(info.pageCount.toString());
                            setCoverUrl(secureThumb);
                          }}
                          style={{
                            opacity: isSelected ? 1 : 0.5,
                            borderWidth: isSelected ? 2 : 0,
                            borderColor: colors.primary,
                            borderRadius: 8,
                            padding: isSelected ? 2 : 0,
                          }}
                        >
                          <BookCover
                            book={{ title: info.title, author: info.authors?.[0], coverUrl: secureThumb }}
                            width={60} height={85} borderRadius={6}
                          />
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )} */}

              {coverUrl && (
                <TouchableOpacity onPress={() => setCoverUrl(null)}>
                  <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 12 }}>✕ Quitar portada</Text>
                </TouchableOpacity>
              )}
            </View>

            {!coverUrl && (
              <>
                <Text style={m.label}>Color de portada</Text>
                <View style={m.colorRow}>
                  {COVER_COLORS.map(c => (
                    <TouchableOpacity key={c} style={[m.colorDot, { backgroundColor: c }, color === c && m.colorDotSelected]} onPress={() => setColor(c)} />
                  ))}
                </View>
              </>
            )}

            <Text style={m.label}>Título *</Text>
    <TextInput
  style={m.input}
  value={title}
  onChangeText={(text) => {
    setTitle(text);

    if (text.trim().length < 2) {
      setBookOptions([]);
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(text)}&maxResults=6&key=${GOOGLE_BOOKS_API_KEY}`
        );

        const data = await res.json();
        setBookOptions(data.items || []);
      } catch (e) {
        console.log(e);
      }
    }, 400);
  }}
  placeholder="Escribe el título..."
  placeholderTextColor={colors.textMuted}
/>
{bookOptions.length > 0 && (
  <View style={m.suggestionsBox}>
    <ScrollView style={{ maxHeight: 260 }}>
      {bookOptions.map((item) => {
        const info = item.volumeInfo;
        const thumb =
          info.imageLinks?.thumbnail?.replace('http://', 'https://');

        return (
          <TouchableOpacity
            key={item.id}
            style={m.suggestionItem}
            onPress={() => {
              setTitle(info.title || '');
              setAuthor(info.authors?.join(', ') || '');
              setTotal(info.pageCount?.toString() || '');
              setCoverUrl(thumb || null);
              setBookOptions([]);
            }}
          > 
            {/* PORTADA */}
            <View style={{ marginRight: 10 }}>
              <BookCover
                book={{
                  title: info.title,
                  author: info.authors?.[0],
                  coverUrl: thumb,
                }}
                width={45}
                height={65}
                borderRadius={6}
              />
            </View>

            {/* TEXTO */}
            <View style={{ flex: 1 }}>
              <Text style={m.suggestionTitle} numberOfLines={1}>
                {info.title}
              </Text>
              <Text style={m.suggestionAuthor} numberOfLines={1}>
                {info.authors?.join(', ') || 'Autor desconocido'}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  </View>
)}
            <Text style={m.label}>Autor</Text>
            <TextInput style={m.input} value={author} onChangeText={setAuthor} placeholder="Ej: Patrick Rothfuss" placeholderTextColor={colors.textMuted} maxLength={60} />

            <TouchableOpacity style={m.favoriteRow} onPress={() => setFavorite(!favorite)}>
              <Ionicons name={favorite ? 'heart' : 'heart-outline'} size={22} color={favorite ? '#E8677A' : colors.textMuted} />
              <Text style={[m.favoriteText, favorite && { color: '#E8677A' }]}>
                {favorite ? 'Marcado como favorito' : 'Marcar como favorito'}
              </Text>
            </TouchableOpacity>

            <Text style={m.label}>Estado</Text>
            <View style={m.statusRow}>
              {STATUSES.map(st => (
                <TouchableOpacity
                  key={st.id}
                  style={[m.statusBtn, status === st.id && { backgroundColor: colors.primaryFixed }]}
                  onPress={() => setStatus(st.id)}
                >
                  <Text style={m.statusEmoji}>{st.emoji}</Text>
                  <Text style={[m.statusText, status === st.id && { color: colors.primary, fontWeight: '600' }]}>
                    {st.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={m.label}>Páginas</Text>
            <View style={m.pagesRow}>
              <View style={{ flex: 1 }}>
                <Text style={m.pagesLabel}>Leídas</Text>
                <TextInput style={m.input} value={pagesRead} onChangeText={setRead} keyboardType="numeric" placeholder="0" placeholderTextColor={colors.textMuted} />
              </View>
              <Text style={m.pagesSep}>/</Text>
              <View style={{ flex: 1 }}>
                <Text style={m.pagesLabel}>Total</Text>
                <TextInput style={m.input} value={totalPages} onChangeText={setTotal} keyboardType="numeric" placeholder="350" placeholderTextColor={colors.textMuted} />
              </View>
            </View>

            <Text style={m.label}>Puntuación</Text>
            <StarRating value={rating} onChange={setRating} />

            <Text style={m.label}>Reseña</Text>
            <TextInput
              style={[m.input, { height: 100, textAlignVertical: 'top' }]}
              value={review} onChangeText={setReview}
              placeholder="¿Qué te ha parecido?" placeholderTextColor={colors.textMuted}
              multiline maxLength={500}
            />

            {editingBook && (
              <TouchableOpacity style={m.deleteBtn} onPress={handleDelete}>
                <Text style={m.deleteBtnText}>{t('deleteBookCollection')}</Text>
              </TouchableOpacity>
            )}
          </ScrollView>

          {/* Overlay de confirmación (View, NO un Modal anidado) */}
          {confirmDeleteVisible && (
            <View style={cd.overlay}>
              <View style={cd.card}>
                <Text style={cd.emoji}>🗑️</Text>
                <Text style={cd.title}>{t('deleteBookConfirm')}</Text>
                <Text style={cd.message}>
                  ¿Seguro que quieres borrar "{editingBook?.title}" de tu colección? Esta acción no se puede deshacer.
                </Text>
                <View style={cd.actions}>
                  <TouchableOpacity style={cd.cancelBtn} onPress={() => setConfirmDeleteVisible(false)}>
                    <Text style={cd.cancelText}>{t('cancel')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={cd.deleteBtn} onPress={confirmDelete}>
                    <Text style={cd.deleteText}>{t('delete')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const m = StyleSheet.create({
    suggestionsBox: {
  backgroundColor: colors.surfaceContainer,
  borderRadius: 12,
  marginTop: 6,
  overflow: 'hidden',
  borderWidth: 1,
  borderColor: colors.surfaceContainerHigh,
},

suggestionItem: {
  flexDirection: 'row',
  padding: 10,
  alignItems: 'center',
  borderBottomWidth: 1,
  borderBottomColor: colors.surfaceContainerHigh,
},

suggestionTitle: {
  color: colors.text,
  fontSize: 13,
  fontWeight: '600',
},

suggestionAuthor: {
  color: colors.textMuted,
  fontSize: 12,
  marginTop: 2,
},
  overlay:          { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet:            { backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 40, maxHeight: '92%' },
  topBar:           { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  cancel:           { color: colors.textMuted, fontSize: 15 },
  topTitle:         { color: colors.text, fontSize: 16, fontWeight: '600' },
  save:             { color: colors.primary, fontSize: 15, fontWeight: '600' },
  saveDisabled:     { opacity: 0.3 },
  label:            { color: colors.textMuted, fontSize: 12, marginBottom: 8, marginTop: 14 },
  input:            { backgroundColor: colors.surfaceContainer, color: colors.text, borderRadius: 12, padding: 14, fontSize: 14 },
  searchCoverBtn:   { marginTop: 10, backgroundColor: colors.primaryFixed, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  searchCoverText:  { color: colors.primary, fontSize: 13, fontWeight: '600' },
  colorRow:         { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colorDot:         { width: 36, height: 36, borderRadius: 18 },
  colorDotSelected: { borderWidth: 3, borderColor: colors.primary },
  favoriteRow:      { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, backgroundColor: colors.surfaceContainer, borderRadius: 12, padding: 14 },
  favoriteText:     { color: colors.textMuted, fontSize: 14 },
  statusRow:        { flexDirection: 'row', gap: 8 },
  statusBtn:        { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, backgroundColor: colors.surfaceContainer, gap: 4 },
  statusEmoji:      { fontSize: 18 },
  statusText:       { color: colors.textMuted, fontSize: 11 },
  pagesRow:         { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  pagesLabel:       { color: colors.textMuted, fontSize: 11, marginBottom: 6 },
  pagesSep:         { color: colors.textMuted, fontSize: 20, paddingBottom: 14 },
  deleteBtn:        { backgroundColor: '#FADBD8', padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 26, marginBottom: 14, borderWidth: 1, borderColor: '#E6B0AA' },
  deleteBtnText:    { color: '#C0392B', fontWeight: '600', fontSize: 15 },
});

const cd = StyleSheet.create({
  overlay:    { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 30, zIndex: 999 },
  card:       { backgroundColor: colors.surfaceContainerLowest, borderRadius: 20, padding: 24, width: '100%', maxWidth: 320, alignItems: 'center' },
  emoji:      { fontSize: 32, marginBottom: 10 },
  title:      { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 8 },
  message:    { fontSize: 13, color: colors.textMuted, textAlign: 'center', lineHeight: 19, marginBottom: 20 },
  actions:    { flexDirection: 'row', gap: 10, width: '100%' },
  cancelBtn:  { flex: 1, backgroundColor: colors.surfaceContainer, borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
  cancelText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  deleteBtn:  { flex: 1, backgroundColor: '#FADBD8', borderRadius: 14, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: '#E6B0AA' },
  deleteText: { color: '#C0392B', fontSize: 14, fontWeight: '700' },
});