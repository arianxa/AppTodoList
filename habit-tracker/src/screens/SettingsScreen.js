import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

const EMOJIS = ['⭐', '🎯', '📝', '🎨', '🎵', '🌱', '☀️', '🍎', '💻', '🧹'];
const COLOR_OPTIONS = [
  colors.purple,
  colors.teal,
  colors.amber,
  colors.pink,
  colors.blue,
  colors.coral,
  colors.green,
];

export default function SettingsScreen() {
  const [customHabits, setCustomHabits] = useState([]);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [color, setColor] = useState(COLOR_OPTIONS[0]);

  useEffect(() => {
    loadCustomHabits();
  }, []);

  const loadCustomHabits = async () => {
    try {
      const stored = await AsyncStorage.getItem('customHabits');
      if (stored) setCustomHabits(JSON.parse(stored));
    } catch (e) {
      console.log('Error cargando hábitos personalizados', e);
    }
  };

  const saveCustomHabits = async (list) => {
    setCustomHabits(list);
    try {
      await AsyncStorage.setItem('customHabits', JSON.stringify(list));
    } catch (e) {
      console.log('Error guardando hábitos personalizados', e);
    }
  };

  const addHabit = () => {
    if (!name.trim()) return;
    const newHabit = {
      id: `custom-${Date.now()}`,
      name: name.trim(),
      emoji,
      color,
      type: 'boolean',
    };
    saveCustomHabits([...customHabits, newHabit]);
    setName('');
    setEmoji(EMOJIS[0]);
    setColor(COLOR_OPTIONS[0]);
  };

  const deleteHabit = (id) => {
    saveCustomHabits(customHabits.filter((h) => h.id !== id));
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Text style={styles.title}>Ajustes</Text>

        <View style={styles.formCard}>
          <Text style={styles.label}>Añadir hábito</Text>

          <TextInput
            style={styles.input}
            placeholder="Nombre del hábito"
            placeholderTextColor={colors.textMuted}
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.subLabel}>Icono</Text>
          <View style={styles.row}>
            {EMOJIS.map((e) => (
              <TouchableOpacity
                key={e}
                style={[styles.emojiBtn, emoji === e && styles.emojiBtnActive]}
                onPress={() => setEmoji(e)}
              >
                <Text style={styles.emojiText}>{e}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.subLabel}>Color</Text>
          <View style={styles.row}>
            {COLOR_OPTIONS.map((c) => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.colorDot,
                  { backgroundColor: c },
                  color === c && styles.colorDotActive,
                ]}
                onPress={() => setColor(c)}
              />
            ))}
          </View>

          <TouchableOpacity style={styles.addBtn} onPress={addHabit}>
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addBtnText}>Añadir hábito</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.listTitle}>Tus hábitos personalizados</Text>
        <FlatList
          data={customHabits}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 40 }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>Todavía no has añadido ninguno</Text>
          }
          renderItem={({ item }) => (
            <View style={styles.habitRow}>
              <View style={[styles.iconCircle, { backgroundColor: item.color }]}>
                <Text style={styles.emojiText}>{item.emoji}</Text>
              </View>
              <Text style={styles.habitName}>{item.name}</Text>
              <TouchableOpacity onPress={() => deleteHabit(item.id)}>
                <Ionicons name="trash-outline" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          )}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 16, paddingTop: 10 },
  title: { color: colors.text, fontSize: 28, fontWeight: 'bold', marginBottom: 16 },
  formCard: { backgroundColor: colors.cardAlt, borderRadius: 16, padding: 16, marginBottom: 24 },
  label: { color: colors.text, fontSize: 16, fontWeight: '600', marginBottom: 12 },
  subLabel: { color: colors.textMuted, fontSize: 13, marginTop: 12, marginBottom: 8 },
  input: {
    backgroundColor: colors.card,
    color: colors.text,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  emojiBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emojiBtnActive: { borderWidth: 2, borderColor: colors.purple },
  emojiText: { fontSize: 18 },
  colorDot: { width: 32, height: 32, borderRadius: 16 },
  colorDotActive: { borderWidth: 3, borderColor: '#fff' },
  addBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.purple,
    borderRadius: 10,
    paddingVertical: 12,
    marginTop: 16,
  },
  addBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  listTitle: { color: colors.text, fontSize: 16, fontWeight: '600', marginBottom: 10 },
  emptyText: { color: colors.textMuted, fontSize: 13 },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.cardAlt,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  iconCircle: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  habitName: { color: colors.text, flex: 1, fontSize: 15 },
});