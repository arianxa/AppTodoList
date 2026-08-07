import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { colors as staticColors } from '../theme/colors';
import { supabase } from '../utils/supabaseClient';

const CATEGORIES = [
  { id: 'duda',       label: 'Duda' },
  { id: 'error',      label: 'Error' },
  { id: 'sugerencia', label: 'Sugerencia' },
];

export default function ContactScreen() {
  const navigation = useNavigation();
  const { settings, colors } = useSettings();
  const { profile } = useAuth();
  const c = colors ?? staticColors;
  const styles = makeStyles(c);

  const [category, setCategory] = useState('duda');
  const [emailInput, setEmailInput] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [authUser, setAuthUser] = useState(null);

  // Estado para controlar la visibilidad del texto de éxito
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  // Estado para controlar mensajes de error en la vista
  const [errorMessage, setErrorMessage] = useState('');

  // Cargar usuario autenticado al abrir la pantalla si existe
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) {
        setAuthUser(data.user);
        if (data.user.email) {
          setEmailInput(data.user.email);
        }
      }
    });
  }, []);

  // Vaciar campos
  const resetForm = () => {
    setMessage('');
    setCategory('duda');
    if (!authUser?.email) {
      setEmailInput('');
    }
  };

  // Validación de email
  const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  };

  const isEmailValid = isValidEmail(emailInput);
  const isMessageValid = message.trim().length > 0;
  const isValid = isEmailValid && isMessageValid;

  const handleSend = async () => {
    if (!isValid || sending) return;
    setSending(true);
    setShowSuccessMessage(false);
    setErrorMessage('');

    const cleanEmail = emailInput.trim();
    const finalUserId = authUser?.id || profile?.id || null;
    const finalName = settings?.userName || profile?.name || 'Usuario Luzara';
    const finalCategory = category || 'duda';
    const finalMessage = message.trim();

    const payload = {
      name: finalName,
      email: cleanEmail,
      category: finalCategory,
      message: finalMessage,
      user_id: finalUserId,
    };

    try {
      // 1. Guardar en la base de datos de Supabase
      const { error: insertError } = await supabase.from('support_messages').insert([{
        user_id: finalUserId,
        name: finalName,
        email: cleanEmail,
        category: finalCategory,
        message: finalMessage,
      }]);

      if (insertError) {
        console.error('[ContactScreen] Error BD:', insertError);
        setErrorMessage(insertError.message || 'Error al guardar el mensaje.');
        setSending(false);
        return;
      }

      // 2. Notificación vía Edge Function
      const { error: fnError } = await supabase.functions.invoke('notify-support-message', {
        body: payload,
      });

      if (fnError) {
        console.warn('[ContactScreen] Aviso por correo no entregado:', fnError);
      }

      // 3. Vaciar formulario
      resetForm();

      // 4. Mostrar el mensaje en pantalla
      setShowSuccessMessage(true);

      // Ocultar el mensaje automáticamente tras 10 segundos
      setTimeout(() => {
        setShowSuccessMessage(false);
      }, 10000);

    } catch (err) {
      console.error('[ContactScreen] Excepción:', err);
      setErrorMessage('Ocurrió un error inesperado al enviar el correo.');
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.background }]} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={22} color={c.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Contactar</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        
        {/* Email de contacto (Obligatorio) */}
        <Text style={styles.label}>
          Tu correo electrónico <Text style={styles.required}>*</Text>
        </Text>
        <TextInput
          style={[styles.input, emailInput.length > 0 && !isEmailValid && styles.inputError]}
          value={emailInput}
          onChangeText={(text) => {
            setEmailInput(text);
            if (showSuccessMessage) setShowSuccessMessage(false);
          }}
          placeholder="ejemplo@correo.com"
          placeholderTextColor={c.textMuted}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        {emailInput.length > 0 && !isEmailValid && (
          <Text style={styles.errorText}>Introduce un correo electrónico válido.</Text>
        )}

        {/* Selección de Categoría */}
        <Text style={styles.label}>¿Sobre qué nos escribes?</Text>
        <View style={styles.chipRow}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.chip, category === cat.id && styles.chipActive]}
              onPress={() => setCategory(cat.id)}
            >
              <Text style={[styles.chipText, category === cat.id && styles.chipTextActive]}>{cat.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Área del Mensaje (Obligatorio) */}
        <Text style={styles.label}>
          Cuéntanos <Text style={styles.required}>*</Text>
        </Text>
        <TextInput
          style={styles.textArea}
          value={message}
          onChangeText={(text) => {
            setMessage(text);
            if (showSuccessMessage) setShowSuccessMessage(false);
          }}
          placeholder="Escribe aquí tu mensaje..."
          placeholderTextColor={c.textMuted}
          multiline
          numberOfLines={6}
          maxLength={1000}
        />

        {/* Botón de Enviar */}
        <TouchableOpacity
          style={[styles.sendBtn, (!isValid || sending) && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!isValid || sending}
        >
          {sending ? (
            <ActivityIndicator color={c.onPrimary} />
          ) : (
            <Text style={styles.sendBtnText}>Enviar</Text>
          )}
        </TouchableOpacity>

        {/* --- BANNER / TEXTO DE ÉXITO INTEGRADO --- */}
        {showSuccessMessage && (
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={20} color="#2e7d32" />
            <Text style={styles.successText}>
              ¡Correo enviado correctamente! Nos pondremos en contacto contigo lo antes posible.
            </Text>
          </View>
        )}

        {/* BANNER DE ERROR (Por si falla algo) */}
        {errorMessage.length > 0 && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={20} color="#d32f2f" />
            <Text style={styles.errorBannerText}>{errorMessage}</Text>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c) => StyleSheet.create({
  container:     { flex: 1 },
  header:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10 },
  backBtn:       { width: 36, height: 36, borderRadius: 18, backgroundColor: c.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
  title:         { fontSize: 20, fontWeight: '600', color: c.text },
  headerSpacer:  { width: 36, height: 36 },

  label:         { fontSize: 13, color: c.textMuted, marginBottom: 10, marginTop: 18 },
  required:      { color: '#e53935', fontWeight: 'bold' },
  input:         { backgroundColor: c.surfaceContainer, color: c.text, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  inputError:    { borderWidth: 1, borderColor: '#e53935' },
  errorText:     { color: '#e53935', fontSize: 12, marginTop: 4, marginLeft: 4 },

  chipRow:       { flexDirection: 'row', gap: 8 },
  chip:          { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: c.surfaceContainer },
  chipActive:    { backgroundColor: c.primary },
  chipText:      { color: c.textMuted, fontSize: 14, fontWeight: '500' },
  chipTextActive: { color: c.onPrimary },

  textArea:      { backgroundColor: c.surfaceContainer, color: c.text, borderRadius: 14, padding: 14, fontSize: 15, height: 140, textAlignVertical: 'top' },

  sendBtn:       { backgroundColor: c.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 22 },
  sendBtnDisabled: { opacity: 0.4 },
  sendBtnText:   { color: c.onPrimary, fontSize: 15, fontWeight: '600' },

  // Estilos para el mensaje de éxito en verde
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f5e9',
    borderColor: '#a5d6a7',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginTop: 18,
    gap: 10,
  },
  successText: {
    color: '#1b5e20',
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },

  // Estilos para el banner de error en rojo
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffebee',
    borderColor: '#ef9a9a',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginTop: 18,
    gap: 10,
  },
  errorBannerText: {
    color: '#c62828',
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
});