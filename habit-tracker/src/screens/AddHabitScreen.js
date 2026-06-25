import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, Switch, Platform } from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors } from '../theme/colors';
import { useHabitsContext as useHabits } from '../context/HabitsContext';
import { requestPermissions, scheduleHabitNotification, cancelHabitNotification } from '../utils/notifications';

const EMOJIS = ['💧','💊','💪','📚','🚽','😴','🧘','🚶','🥗','😊','🌿','🎯','✍️','🍎','☕','🎵','🧹','💻','🐾','❤️'];
const COLORS = ['#5DCAA5','#7F77DD','#EF9F27','#ED93B1','#378ADD','#AFA9EC','#639922','#D85A30','#E8677A','#54C4D0'];

export default function AddHabitScreen({ navigation, route }) {
  const editingHabit = route.params?.habit ?? null;
  const { addHabit, editHabit } = useHabits();

  const [name, setName]                   = useState(editingHabit?.name ?? '');
  const [emoji, setEmoji]                 = useState(editingHabit?.emoji ?? '🌿');
  const [color, setColor]                 = useState(editingHabit?.color ?? '#5DCAA5');
  const [type, setType]                   = useState(editingHabit?.type ?? 'boolean');
  const [goal, setGoal]                   = useState(editingHabit?.goal?.toString() ?? '1');
  const [unit, setUnit]                   = useState(editingHabit?.unit ?? '');
  const [reminderEnabled, setReminderEnabled] = useState(!!editingHabit?.reminder);
  const [showPicker, setShowPicker] = useState(false);

  const [reminderTime, setReminderTime] = useState(() => {
    const d = new Date();
    if (editingHabit?.reminder) {
      const [hour, minute] = editingHabit.reminder.split(':').map(Number);
      d.setHours(hour, minute, 0, 0);
    } else {
      d.setHours(9, 0, 0, 0);
    }
    return d;
  });

  const isValid = name.trim().length > 0;

  const reminderString = `${String(reminderTime.getHours()).padStart(2, '0')}:${String(reminderTime.getMinutes()).padStart(2, '0')}`;

 const handleSave = async () => {
  if (!isValid) return;
  console.log('isValid OK');

  try {
    const habit = {
      ...(editingHabit ?? {}),
      name: name.trim(),
      emoji,
      color,
      type,
      goal: type === 'counter' ? Number(goal) : undefined,
      unit: type === 'counter' ? unit : undefined,
      reminder: reminderEnabled ? reminderString : undefined,
      notificationId: null,
    };

    console.log('habit a guardar:', JSON.stringify(habit));

    if (editingHabit) {
      await editHabit(habit);
    } else {
      await addHabit(habit);
    }

    console.log('guardado OK');
    navigation.goBack();
  } catch (e) {
    console.log('ERROR en handleSave:', e.message);
  }
};

  return (
    <SafeAreaView style={styles.container}>
      {/* Barra superior */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.cancel}>Cancelar</Text>
        </TouchableOpacity>
        <Text style={styles.topTitle}>{editingHabit ? 'Editar hábito' : 'Nuevo hábito'}</Text>
        <TouchableOpacity onPress={handleSave} disabled={!isValid}>
          <Text style={[styles.save, !isValid && styles.saveDisabled]}>Guardar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body}>

        {/* Preview */}
        <View style={styles.preview}>
          <View style={[styles.previewCircle, { backgroundColor: color }]}>
            <Text style={styles.previewEmoji}>{emoji}</Text>
          </View>
          <Text style={styles.previewName}>{name || 'Nombre del hábito'}</Text>
        </View>

        {/* Nombre */}
        <Text style={styles.label}>Nombre</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Ej: Beber agua"
          placeholderTextColor={colors.textMuted}
          maxLength={30}
        />

        {/* Emoji */}
        <Text style={styles.label}>Emoji</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.emojiRow}>
          {EMOJIS.map((e) => (
            <TouchableOpacity
              key={e}
              style={[styles.emojiBtn, emoji === e && styles.emojiBtnSelected]}
              onPress={() => setEmoji(e)}
            >
              <Text style={styles.emojiText}>{e}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Color */}
        <Text style={styles.label}>Color</Text>
        <View style={styles.colorRow}>
          {COLORS.map((c) => (
            <TouchableOpacity
              key={c}
              style={[styles.colorDot, { backgroundColor: c }, color === c && styles.colorDotSelected]}
              onPress={() => setColor(c)}
            />
          ))}
        </View>

        {/* Tipo */}
        <Text style={styles.label}>Tipo</Text>
        <View style={styles.typeRow}>
          {[
            { value: 'boolean', label: '✅ Sí/No' },
            { value: 'counter', label: '🔢 Contador' },
            { value: 'mood',    label: '😊 Ánimo' },
          ].map((t) => (
            <TouchableOpacity
              key={t.value}
              style={[styles.typeBtn, type === t.value && styles.typeBtnSelected]}
              onPress={() => setType(t.value)}
            >
              <Text style={[styles.typeBtnText, type === t.value && styles.typeBtnTextSelected]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Objetivo — solo contador */}
        {type === 'counter' && (
          <>
            <Text style={styles.label}>Objetivo</Text>
            <View style={styles.row}>
              <TextInput
                style={[styles.input, { flex: 1, marginRight: 8 }]}
                value={goal}
                onChangeText={setGoal}
                keyboardType="numeric"
                placeholder="8"
                placeholderTextColor={colors.textMuted}
              />
              <TextInput
                style={[styles.input, { flex: 2 }]}
                value={unit}
                onChangeText={setUnit}
                placeholder="vasos, km, min..."
                placeholderTextColor={colors.textMuted}
              />
            </View>
          </>
        )}

        {/* Recordatorio */}
        <View style={styles.reminderRow}>
          <Text style={styles.label}>Recordatorio diario</Text>
          <Switch
            value={reminderEnabled}
            onValueChange={setReminderEnabled}
            trackColor={{ false: colors.card, true: colors.purple }}
            thumbColor="#fff"
          />
        </View>

        {reminderEnabled && (
          <TouchableOpacity
            style={styles.timeButton}
            onPress={() => setShowPicker(true)}
          >
            <Text style={styles.timeButtonText}>🕐 {reminderString}</Text>
          </TouchableOpacity>
        )}

        {showPicker && (
          <DateTimePicker
            value={reminderTime}
            mode="time"
            is24Hour={true}
            display="default"
          onChange={(event, selectedDate) => {
  if (Platform.OS === 'android') {
    setShowPicker(false);
    if (event.type === 'set' && selectedDate) {
      setReminderTime(selectedDate);
    }
  } else {
    if (selectedDate) setReminderTime(selectedDate);
  }
}}
          />
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.card,
  },
  cancel:         { color: colors.textMuted, fontSize: 16 },
  topTitle:       { color: colors.text, fontSize: 17, fontWeight: '600' },
  save:           { color: colors.purple, fontSize: 16, fontWeight: '600' },
  saveDisabled:   { opacity: 0.3 },
  body:           { padding: 16, paddingBottom: 40 },
  preview:        { alignItems: 'center', marginBottom: 24 },
  previewCircle: {
    width: 72, height: 72, borderRadius: 36,
    justifyContent: 'center', alignItems: 'center', marginBottom: 8,
  },
  previewEmoji:   { fontSize: 32 },
  previewName:    { color: colors.text, fontSize: 18, fontWeight: '600' },
  label:          { color: colors.textMuted, fontSize: 13, marginBottom: 8, marginTop: 16 },
  input: {
    backgroundColor: colors.card, color: colors.text,
    borderRadius: 12, padding: 14, fontSize: 15,
  },
  emojiRow:       { marginBottom: 4 },
  emojiBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card,
    justifyContent: 'center', alignItems: 'center', marginRight: 8,
  },
  emojiBtnSelected: { borderWidth: 2, borderColor: colors.purple },
  emojiText:      { fontSize: 22 },
  colorRow:       { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colorDot:       { width: 36, height: 36, borderRadius: 18 },
  colorDotSelected: { borderWidth: 3, borderColor: '#fff' },
  typeRow:        { flexDirection: 'row', gap: 8 },
  typeBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 12,
    backgroundColor: colors.card, alignItems: 'center',
  },
  typeBtnSelected:     { backgroundColor: colors.purple },
  typeBtnText:         { color: colors.textMuted, fontSize: 13 },
  typeBtnTextSelected: { color: '#fff', fontWeight: '600' },
  row:            { flexDirection: 'row' },
  reminderRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: 16,
  },
  pickerWrapper: {
    backgroundColor: colors.card,
    borderRadius: 12,
    marginTop: 8,
    overflow: 'hidden',
  },
  timeButton: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginTop: 8,
    alignItems: 'center',
  },
  timeButtonText: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '600',
  },
});