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
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import { colors as staticColors } from '../theme/colors';

// Traduce los mensajes de error de Supabase (vienen en inglés) a algo
// que tenga sentido para la usuaria. Si no reconocemos el mensaje,
// mostramos el original tal cual para no ocultar información útil.
function friendlyError(message) {
  if (!message) return 'Ha ocurrido un error. Inténtalo de nuevo.';
  const m = message.toLowerCase();
  if (m.includes('user already registered') || m.includes('already been registered')) {
    return 'Ya existe una cuenta con este correo. Prueba a iniciar sesión.';
  }
  if (m.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos.';
  }
  if (m.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (m.includes('unable to validate email') || m.includes('invalid email')) {
    return 'Ese correo no parece válido.';
  }
  return message;
}

export default function OnboardingScreen() {
  const navigation = useNavigation();
  const { colors, completeOnboarding } = useSettings();
  const { signUp, signIn } = useAuth();
  const c = colors ?? staticColors;

  const [mode, setMode] = useState('signup'); // 'signup' | 'login'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isSignup = mode === 'signup';

  const handleContinue = async () => {
    setError('');
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setError('El correo y la contraseña son obligatorios.');
      return;
    }
    if (isSignup && password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setIsSubmitting(true);

    if (isSignup) {
      const { error: signUpError } = await signUp({
        name: trimmedName || 'Amiga',
        email: trimmedEmail,
        password,
      });
      if (signUpError) {
        setError(friendlyError(signUpError.message));
        setIsSubmitting(false);
        return;
      }
      await completeOnboarding(trimmedName || 'Amiga', trimmedEmail);
      navigation.replace('Tabs');
    } else {
      const { data, error: signInError } = await signIn({ email: trimmedEmail, password });
      if (signInError) {
        setError(friendlyError(signInError.message));
        setIsSubmitting(false);
        return;
      }
      // Recuperamos el nombre guardado en su día, para que Ajustes
      // y el saludo de HomeScreen lo muestren igual que antes de
      // desinstalar la app.
      let resolvedName = 'Amiga';
      if (data?.user?.id) {
        const { data: profileRow } = await supabase
          .from('profiles')
          .select('name')
          .eq('id', data.user.id)
          .single();
        if (profileRow?.name) resolvedName = profileRow.name;
      }
      await completeOnboarding(resolvedName, trimmedEmail);
      navigation.replace('Tabs');
    }

    setIsSubmitting(false);
  };

  const toggleMode = () => {
    setError('');
    setMode(isSignup ? 'login' : 'signup');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.background }]} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={[styles.avatar, { backgroundColor: c.primaryFixed }]}>
              <Text style={[styles.avatarText, { color: c.primary }]}>🌿</Text>
            </View>
            <Text style={[styles.title, { color: c.text }]}>Bienvenida a Sentir</Text>
            <Text style={[styles.subtitle, { color: c.textMuted }]}>
              {isSignup
                ? 'Crea tu cuenta para que tus datos no se pierdan aunque cambies de móvil.'
                : 'Inicia sesión para recuperar tu cuenta.'}
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: c.surfaceContainer }]}>
            {isSignup && (
              <>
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
              </>
            )}

            <Text style={[styles.label, { color: c.text, marginTop: isSignup ? 8 : 0 }]}>Correo</Text>
            <TextInput
              style={[styles.input, { backgroundColor: c.surfaceContainerLowest, color: c.text }]}
              value={email}
              onChangeText={setEmail}
              placeholder="tu@email.com"
              placeholderTextColor={c.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              maxLength={60}
              autoFocus={!isSignup}
            />

            <Text style={[styles.label, { color: c.text, marginTop: 8 }]}>Contraseña</Text>
            <TextInput
              style={[styles.input, { backgroundColor: c.surfaceContainerLowest, color: c.text }]}
              value={password}
              onChangeText={setPassword}
              placeholder="Mínimo 6 caracteres"
              placeholderTextColor={c.textMuted}
              secureTextEntry
              autoCapitalize="none"
            />

            {isSignup && (
              <>
                <Text style={[styles.label, { color: c.text, marginTop: 8 }]}>Repite la contraseña</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: c.surfaceContainerLowest, color: c.text }]}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Repite tu contraseña"
                  placeholderTextColor={c.textMuted}
                  secureTextEntry
                  autoCapitalize="none"
                />
              </>
            )}

            {!!error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <Text style={[styles.helper, { color: c.textMuted }]}>
              {isSignup ? 'Puedes cambiar el nombre después en Ajustes.' : ' '}
            </Text>

            <TouchableOpacity
              style={[styles.button, { backgroundColor: c.primary }]}
              onPress={handleContinue}
              disabled={isSubmitting}
              activeOpacity={0.85}
            >
              <Text style={[styles.buttonText, { color: c.onPrimary }]}>
                {isSubmitting ? 'Guardando...' : isSignup ? 'Crear cuenta' : 'Iniciar sesión'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={toggleMode} style={styles.switchModeBtn} disabled={isSubmitting}>
              <Text style={[styles.switchModeText, { color: c.primary }]}>
                {isSignup ? '¿Ya tienes cuenta? Inicia sesión' : '¿Aún no tienes cuenta? Crea una'}
              </Text>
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
  errorBox: {
    backgroundColor: '#FCEBEB',
    borderRadius: 12,
    padding: 10,
    marginTop: 4,
    marginBottom: 8,
  },
  errorText: { color: '#BA1A1A', fontSize: 12, fontWeight: '600', textAlign: 'center' },
  button: {
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 15, fontWeight: '600' },
  switchModeBtn: { marginTop: 14, alignItems: 'center' },
  switchModeText: { fontSize: 13, fontWeight: '600' },
});