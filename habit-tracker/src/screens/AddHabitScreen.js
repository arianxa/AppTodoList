import React, { useState } from 'react';
import {
  View, Text, TextInput, ScrollView, TouchableOpacity,
  StyleSheet, Switch, Platform, KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useHabitsContext as useHabits } from '../context/HabitsContext';
import { useSettings } from '../context/SettingsContext';
import { getText } from '../utils/i18n';

const EMOJIS = ['🌿','💧','💊','💪','📚','😴','🧘','🚶','🥗','😊','🎯','✍️','🍎','☕','🎵','🧹','💻','🐾','❤️','🏃','🧃','🌞','📝','🎨'];

const COLORS = [
  '#5DCAA5','#7F77DD','#EF9F27','#ED93B1',
  '#378ADD','#AFA9EC','#639922','#D85A30',
  '#E8677A','#54C4D0','#8A9A84','#A89070',
];

const TYPES = [
  { value: 'boolean', label: 'Sí / No',   icon: 'checkmark-circle-outline', desc: 'Lo haces o no' },
  { value: 'counter', label: 'Contador',   icon: 'add-circle-outline',       desc: 'Cuenta cuántas veces' },
  { value: 'mood',    label: 'Ánimo',      icon: 'happy-outline',            desc: 'Registra tu estado' },
];

export default function AddHabitScreen({ navigation, route }) {
  const editingHabit = route.params?.habit ?? null;
  const { addHabit, editHabit } = useHabits();
  const { settings } = useSettings();
  const t = (key) => getText(key, settings.language);

  const [name, setName]               = useState(editingHabit?.name ?? '');
  const [emoji, setEmoji]             = useState(editingHabit?.emoji ?? '🌿');
  const [color, setColor]             = useState(editingHabit?.color ?? '#8A9A84');
  const [type, setType]               = useState(editingHabit?.type ?? 'boolean');
  const [goal, setGoal]               = useState(editingHabit?.goal?.toString() ?? '1');
  const [unit, setUnit]               = useState(editingHabit?.unit ?? '');
  const [reminderEnabled, setReminderEnabled] = useState(!!editingHabit?.reminder);
  const [showPicker, setShowPicker]   = useState(false);
  const [reminderTime, setReminderTime] = useState(() => {
    const d = new Date();
    if (editingHabit?.reminder) {
      const [h, m] = editingHabit.reminder.split(':').map(Number);
      d.setHours(h, m, 0, 0);
    } else {
      d.setHours(9, 0, 0, 0);
    }
    return d;
  });

  const isValid = name.trim().length > 0;
  const reminderString = `${String(reminderTime.getHours()).padStart(2, '0')}:${String(reminderTime.getMinutes()).padStart(2, '0')}`;

  const handleSave = async () => {
    if (!isValid) return;
    try {
      const habit = {
        ...(editingHabit ?? {}),
        name: name.trim(),
        emoji, color, type,
        goal: type === 'counter' ? Number(goal) : undefined,
        unit: type === 'counter' ? unit : undefined,
        reminder: reminderEnabled ? reminderString : undefined,
        notificationId: null,
      };
      if (editingHabit) await editHabit(habit);
      else await addHabit(habit);
      navigation.goBack();
    } catch (e) {
      console.log('ERROR:', e.message);
    }
  };

  return (
    <View style={s.overlay}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={s.sheet}
      >
        {/* Handle */}
        <View style={s.handle} />

        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.closeBtn}>
            <Ionicons name="close" size={20} color={colors.textMuted} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>{editingHabit ? t('editHabit') : t('newHabit')}</Text>
          <TouchableOpacity
            onPress={handleSave}
            disabled={!isValid}
            style={[s.saveBtn, !isValid && s.saveBtnDisabled]}
          >
            <Text style={s.saveBtnText}>{t('save')}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={s.body}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Preview */}
          <View style={s.preview}>
            <View style={[s.previewCircle, { backgroundColor: color + '30' }]}>
              <View style={[s.previewCircleInner, { backgroundColor: color }]}>
                <Text style={s.previewEmoji}>{emoji}</Text>
              </View>
            </View>
            <Text style={s.previewName}>{name || 'Nombre del hábito'}</Text>
            <Text style={s.previewType}>
              {TYPES.find(t => t.value === type)?.label}
            </Text>
          </View>

          {/* Nombre */}
          <Text style={s.label}>Nombre</Text>
          <TextInput
            style={s.input}
            value={name}
            onChangeText={setName}
            placeholder="Ej: Beber agua"
            placeholderTextColor={colors.textMuted}
            maxLength={30}
            autoFocus={!editingHabit}
          />

          {/* Emoji */}
          <Text style={s.label}>Emoji</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.emojiScroll}>
            {EMOJIS.map(e => (
              <TouchableOpacity
                key={e}
                style={[s.emojiBtn, emoji === e && { backgroundColor: color + '30', borderColor: color, borderWidth: 1.5 }]}
                onPress={() => setEmoji(e)}
              >
                <Text style={s.emojiText}>{e}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Color */}
          <Text style={s.label}>Color</Text>
          <View style={s.colorRow}>
            {COLORS.map(c => (
              <TouchableOpacity
                key={c}
                style={[s.colorDot, { backgroundColor: c }]}
                onPress={() => setColor(c)}
              >
                {color === c && (
                  <Ionicons name="checkmark" size={16} color="#fff" />
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* Tipo */}
          <Text style={s.label}>Tipo de hábito</Text>
          <View style={s.typeRow}>
            {TYPES.map(t => (
              <TouchableOpacity
                key={t.value}
                style={[s.typeCard, type === t.value && { backgroundColor: color + '20', borderColor: color, borderWidth: 1.5 }]}
                onPress={() => setType(t.value)}
              >
                <Ionicons name={t.icon} size={22} color={type === t.value ? color : colors.textMuted} />
                <Text style={[s.typeLabel, type === t.value && { color: color, fontWeight: '600' }]}>{t.label}</Text>
                <Text style={s.typeDesc}>{t.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Objetivo (solo contador) */}
          {type === 'counter' && (
            <>
              <Text style={s.label}>Objetivo diario</Text>
              <View style={s.goalRow}>
                <TextInput
                  style={[s.input, { flex: 1 }]}
                  value={goal}
                  onChangeText={setGoal}
                  keyboardType="numeric"
                  placeholder="8"
                  placeholderTextColor={colors.textMuted}
                />
                <TextInput
                  style={[s.input, { flex: 2, marginLeft: 8 }]}
                  value={unit}
                  onChangeText={setUnit}
                  placeholder="vasos, km, min..."
                  placeholderTextColor={colors.textMuted}
                />
              </View>
            </>
          )}

          {/* Recordatorio */}
          <View style={s.reminderCard}>
            <View style={s.reminderTop}>
              <View style={s.reminderLeft}>
                <View style={[s.reminderIcon, { backgroundColor: color + '20' }]}>
                  <Ionicons name="alarm-outline" size={18} color={color} />
                </View>
                <View>
                  <Text style={s.reminderTitle}>Recordatorio</Text>
                  <Text style={s.reminderSub}>Notificación diaria</Text>
                </View>
              </View>
              <Switch
                value={reminderEnabled}
                onValueChange={setReminderEnabled}
                trackColor={{ false: colors.surfaceContainerHigh, true: color }}
                thumbColor="#fff"
              />
            </View>
            {reminderEnabled && (
              <TouchableOpacity style={[s.timeBtn, { borderColor: color + '40' }]} onPress={() => setShowPicker(true)}>
                <Ionicons name="time-outline" size={18} color={color} />
                <Text style={[s.timeBtnText, { color }]}>{reminderString}</Text>
                <Ionicons name="chevron-forward" size={16} color={color} />
              </TouchableOpacity>
            )}
          </View>

          {showPicker && (
            <DateTimePicker
              value={reminderTime}
              mode="time"
              is24Hour={true}
              display="default"
              onChange={(event, selectedDate) => {
                if (Platform.OS === 'android') {
                  setShowPicker(false);
                  if (event.type === 'set' && selectedDate) setReminderTime(selectedDate);
                } else {
                  if (selectedDate) setReminderTime(selectedDate);
                }
              }}
            />
          )}

          <View style={{ height: 20 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  overlay:          { flex: 1, backgroundColor: colors.background },
  sheet:            { flex: 1, backgroundColor: colors.background },

  handle:           { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.outlineVariant, alignSelf: 'center', marginTop: 10, marginBottom: 4 },

  header:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: colors.surfaceContainerHigh },
  closeBtn:         { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
  headerTitle:      { color: colors.text, fontSize: 16, fontWeight: '600' },
  saveBtn:          { backgroundColor: colors.primary, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  saveBtnDisabled:  { opacity: 0.3 },
  saveBtnText:      { color: colors.onPrimary, fontSize: 14, fontWeight: '600' },

  body:             { padding: 20, paddingBottom: 40 },

  preview:          { alignItems: 'center', marginBottom: 24 },
  previewCircle:    { width: 90, height: 90, borderRadius: 45, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  previewCircleInner: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
  previewEmoji:     { fontSize: 30 },
  previewName:      { color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: 4 },
  previewType:      { color: colors.textMuted, fontSize: 13 },

  label:            { color: colors.textMuted, fontSize: 12, fontWeight: '500', marginBottom: 8, marginTop: 18, letterSpacing: 0.3 },

  input:            { backgroundColor: colors.surfaceContainer, color: colors.text, borderRadius: 14, padding: 14, fontSize: 15 },

  emojiScroll:      { marginBottom: 4 },
  emojiBtn:         { width: 46, height: 46, borderRadius: 14, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  emojiText:        { fontSize: 22 },

  colorRow:         { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colorDot:         { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },

  typeRow:          { flexDirection: 'row', gap: 8 },
  typeCard:         { flex: 1, backgroundColor: colors.surfaceContainer, borderRadius: 16, padding: 12, alignItems: 'center', gap: 4 },
  typeLabel:        { color: colors.textMuted, fontSize: 12, fontWeight: '500' },
  typeDesc:         { color: colors.textMuted, fontSize: 10, textAlign: 'center', lineHeight: 13 },

  goalRow:          { flexDirection: 'row' },

  reminderCard:     { backgroundColor: colors.surfaceContainer, borderRadius: 16, padding: 14, marginTop: 18 },
  reminderTop:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reminderLeft:     { flexDirection: 'row', alignItems: 'center', gap: 10 },
  reminderIcon:     { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  reminderTitle:    { color: colors.text, fontSize: 14, fontWeight: '500' },
  reminderSub:      { color: colors.textMuted, fontSize: 11, marginTop: 1 },
  timeBtn:          { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, backgroundColor: colors.surfaceContainerHigh, borderRadius: 12, padding: 12, borderWidth: 1 },
  timeBtnText:      { flex: 1, fontSize: 16, fontWeight: '600' },
});   