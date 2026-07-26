import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useSettings } from '../context/SettingsContext';
import { colors as staticColors } from '../theme/colors';

export default function OnboardingScreen() {
  const navigation = useNavigation();
  const { colors, completeOnboarding } = useSettings();
  const c = colors ?? staticColors;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleContinue = async () => {
    setIsSubmitting(true);
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    await completeOnboarding(trimmedName || 'Amiga', trimmedEmail);
    navigation.replace('Tabs');
    setIsSubmitting(false);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.background }]} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={[styles.avatar, { backgroundColor: c.primaryFixed }] }>
              <Text style={[styles.avatarText, { color: c.primary }]}>🌿</Text>
            </View>
            <Text style={[styles.title, { color: c.text }]}>Bienvenida a Sentir</Text>
            <Text style={[styles.subtitle, { color: c.textMuted }]}>Solo necesitamos tu nombre para empezar. Si quieres, también puedes dejar tu correo.</Text>
          </View>

          <View style={[styles.card, { backgroundColor: c.surfaceContainer }] }>
            <Text style={[styles.label, { color: c.text }]}>Tu nombre o apodo</Text>
            <TextInput
              style={[styles.input, { backgroundColor: c.surfaceContainerLowest, color: c.text }]}
              value={name}
              onChangeText={setName}
              placeholder="Ej. Arantxa, Laia o Amiga"
              placeholderTextColor={c.textMuted}
              autoCapitalize="words"
              autoFocus
              maxLength={30}
            />

            <Text style={[styles.label, { color: c.text, marginTop: 8 }]}>Correo (opcional)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: c.surfaceContainerLowest, color: c.text }]}
              value={email}
              onChangeText={setEmail}
              placeholder="tu@email.com"
              placeholderTextColor={c.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              maxLength={60}
            />

            <Text style={[styles.helper, { color: c.textMuted }]}>Puedes cambiarlo después en Ajustes. Sin Google por ahora, para que sea más simple.</Text>
            <TouchableOpacity
              style={[styles.button, { backgroundColor: c.primary }]}
              onPress={handleContinue}
              disabled={isSubmitting}
              activeOpacity={0.85}
            >
              <Text style={[styles.buttonText, { color: c.onPrimary }]}>{
                isSubmitting ? 'Guardando...' : 'Comenzar'
              }</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  hero: { alignItems: 'center', marginBottom: 24 },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarText: { fontSize: 30 },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 8 },
  subtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  card: {
    borderRadius: 24,
    padding: 20,
  },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 8,
  },
  helper: { fontSize: 12, marginBottom: 16 },
  button: {
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 15, fontWeight: '600' },
});
