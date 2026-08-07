import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Switch, TextInput, Modal, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { colors as staticColors } from '../theme/colors';

const APP_VERSION = '0.1.0';

export default function SettingsScreen() {
  const navigation = useNavigation();
  const { settings, colors, updateSetting, clearAllData } = useSettings();
  const { profile, signOut, deleteAccount } = useAuth();
  const c = colors ?? staticColors;

  const [nameModal, setNameModal] = useState(false);
  const [nameInput, setNameInput] = useState(settings.userName);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleSaveName = async () => {
    if (nameInput.trim().length > 0) {
      await updateSetting('userName', nameInput.trim());
    }
    setNameModal(false);
  };

  const handleClearData = () => {
    Alert.alert(
      'Borrar todos los datos',
      'Esta acción eliminará todos tus hábitos, tareas, libros, finanzas y registros. No se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar todo',
          style: 'destructive',
          onPress: async () => {
            await clearAllData();
            Alert.alert('Datos eliminados', 'Todos los datos han sido borrados.');
          },
        },
      ]
    );
  };

  // Cerrar sesión: no borra nada, solo vuelve a la pantalla de login/registro.
  const handleSignOut = () => {
    Alert.alert(
      'Cerrar sesión',
      '¿Seguro que quieres cerrar sesión?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            // Volvemos a Onboarding explícitamente (ahí puede iniciar sesión
            // de nuevo). No dependemos de "hasCompletedOnboarding" porque
            // ese flag local sigue en true tras cerrar sesión.
            navigation.reset({ index: 0, routes: [{ name: 'Onboarding' }] });
          },
        },
      ]
    );
  };

  // Eliminar cuenta: doble confirmación porque es destructivo e irreversible
  // para los datos guardados en la nube (el nombre/correo del perfil).
  const handleDeleteAccount = () => {
    Alert.alert(
      'Eliminar cuenta',
      'Se borrarán los datos de tu cuenta guardados en la nube (nombre y correo). Esta acción no se puede deshacer.\n\n¿Quieres continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Continuar',
          style: 'destructive',
          onPress: () => confirmDeleteAccountFinal(),
        },
      ]
    );
  };

  const confirmDeleteAccountFinal = () => {
    Alert.alert(
      '¿Estás completamente segura?',
      'Última confirmación: se eliminará tu perfil de la nube y también se borrarán los datos guardados en este dispositivo (hábitos, tareas, libros, finanzas).',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sí, eliminar mi cuenta',
          style: 'destructive',
          onPress: async () => {
            setIsDeleting(true);
            const { error } = await deleteAccount();
            if (error) {
              setIsDeleting(false);
              Alert.alert('Error', 'No se pudo eliminar la cuenta. Inténtalo de nuevo.');
              return;
            }
            await clearAllData();
            setIsDeleting(false);
            navigation.reset({ index: 0, routes: [{ name: 'Onboarding' }] });
          },
        },
      ]
    );
  };

  const styles = makeStyles(c);

  const Section = ({ title, children }) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionCard}>{children}</View>
    </View>
  );

  const Row = ({ icon, label, value, onPress, right, last, danger }) => (
    <TouchableOpacity
      style={[styles.row, last && styles.rowLast]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={styles.rowLeft}>
        <View style={[styles.rowIcon, danger && { backgroundColor: c.errorContainer }]}>
          <Ionicons name={icon} size={18} color={danger ? c.error : c.primary} />
        </View>
        <Text style={[styles.rowLabel, danger && { color: c.error }]}>{label}</Text>
      </View>
      <View style={styles.rowRight}>
        {value ? <Text style={styles.rowValue}>{value}</Text> : null}
        {right ?? null}
        {onPress && !right ? <Ionicons name="chevron-forward" size={16} color={danger ? c.error : c.outline} /> : null}
      </View>
    </TouchableOpacity>
  );

  const Divider = () => <View style={styles.divider} />;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.background }]} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={22} color={c.text} />
          </TouchableOpacity>
          <Text style={styles.title}>Ajustes</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Perfil */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Ionicons name="leaf-outline" size={28} color={c.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.profileName}>{settings.userName}</Text>
            <Text style={styles.profileSub}>
              {profile?.email ? profile.email : `Sentir · v${APP_VERSION}`}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => { setNameInput(settings.userName); setNameModal(true); }}
          >
            <Ionicons name="pencil-outline" size={16} color={c.primary} />
          </TouchableOpacity>
        </View>

        {/* Apariencia */}
        <Section title="Apariencia">
          <Row
            icon="moon-outline"
            label="Modo oscuro"
            right={
              <Switch
                value={settings.theme === 'dark'}
                onValueChange={v => updateSetting('theme', v ? 'dark' : 'light')}
                trackColor={{ false: c.outlineVariant, true: c.primary }}
                thumbColor="#fff"
              />
            }
          />
          <Divider />
          <Row
            icon="language-outline"
            label="Idioma"
            value={settings.language === 'es' ? '🇪🇸 Español' : '🇬🇧 English'}
            onPress={() => updateSetting('language', settings.language === 'es' ? 'en' : 'es')}
            last
          />
        </Section>

        {/* Finanzas */}
        <Section title="Finanzas">
          <Row
            icon="cash-outline"
            label="Moneda"
            value={settings.currency}
            onPress={() => {
              const next = { EUR: 'USD', USD: 'GBP', GBP: 'EUR' }[settings.currency];
              updateSetting('currency', next);
            }}
            last
          />
        </Section>

        {/* Notificaciones */}
        <Section title="Notificaciones">
          <Row
            icon="notifications-outline"
            label="Recordatorios de hábitos"
            right={
              <Switch
                value={settings.notifications}
                onValueChange={v => updateSetting('notifications', v)}
                trackColor={{ false: c.outlineVariant, true: c.primary }}
                thumbColor="#fff"
              />
            }
            last
          />
        </Section>

        {/* Estadísticas */}
        <Section title="Estadísticas">
          <Row
            icon="bar-chart-outline"
            label="Ver mis estadísticas"
            onPress={() => navigation.navigate('Stats')}
            last
          />
        </Section>

        {/* Cuenta */}
        <Section title="Cuenta">
          <Row
            icon="log-out-outline"
            label="Cerrar sesión"
            onPress={handleSignOut}
          />
          <Divider />
          <Row
            icon="trash-outline"
            label={isDeleting ? 'Eliminando...' : 'Eliminar cuenta'}
            onPress={isDeleting ? undefined : handleDeleteAccount}
            danger
            last
          />
        </Section>

        {/* Soporte */}
        <Section title="Soporte">
          <Row
            icon="mail-outline"
            label="Contactar / Ayuda"
            onPress={() => navigation.navigate('Contact')}
            last
          />
        </Section>

        {/* Datos locales */}
        <Section title="Datos">
          <TouchableOpacity style={[styles.row, styles.rowLast, styles.rowDanger]} onPress={handleClearData}>
            <View style={styles.rowLeft}>
              <View style={[styles.rowIcon, { backgroundColor: c.errorContainer }]}>
                <Ionicons name="trash-outline" size={18} color={c.error} />
              </View>
              <Text style={[styles.rowLabel, { color: c.error }]}>Borrar todos los datos de este dispositivo</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={c.error} />
          </TouchableOpacity>
        </Section>

        {/* Info */}
        <Section title="Acerca de">
          <Row icon="heart-outline" label="Hecha con 🌿 por Arantxa" last />
        </Section>

        {/* Footer */}
        <Text style={styles.footer}>Sentir v{APP_VERSION}</Text>

      </ScrollView>

      {/* Modal nombre */}
      <Modal visible={nameModal} transparent animationType="fade" onRequestClose={() => setNameModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: c.surfaceContainerLowest }]}>
            <Text style={styles.modalTitle}>Tu nombre</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: c.surfaceContainer, color: c.text }]}
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="¿Cómo te llamas?"
              placeholderTextColor={c.textMuted}
              maxLength={30}
              autoFocus
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setNameModal(false)}>
                <Text style={[styles.modalCancelText, { color: c.textMuted }]}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalSave, { backgroundColor: c.primary }]} onPress={handleSaveName}>
                <Text style={[styles.modalSaveText, { color: c.onPrimary }]}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const makeStyles = (c) => StyleSheet.create({
  container:      { flex: 1 },
  header:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10 },
  backBtn:        { width: 36, height: 36, borderRadius: 18, backgroundColor: c.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
  title:          { fontSize: 26, fontWeight: 'bold', color: c.text },
  headerSpacer:   { width: 36, height: 36 },

  profileCard:    { flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 16, marginBottom: 20, backgroundColor: c.primaryFixed, borderRadius: 20, padding: 16 },
  avatar:         { width: 52, height: 52, borderRadius: 26, backgroundColor: c.surfaceContainerLowest, alignItems: 'center', justifyContent: 'center' },
  profileName:    { fontSize: 17, fontWeight: '600', color: c.primary },
  profileSub:     { fontSize: 12, color: c.textMuted, marginTop: 2 },
  editBtn:        { width: 34, height: 34, borderRadius: 17, backgroundColor: c.surfaceContainerLowest, alignItems: 'center', justifyContent: 'center' },

  section:        { marginHorizontal: 16, marginBottom: 16 },
  sectionTitle:   { fontSize: 12, fontWeight: '600', color: c.textMuted, marginBottom: 6, paddingLeft: 4, letterSpacing: 0.5 },
  sectionCard:    { backgroundColor: c.surfaceContainer, borderRadius: 18, overflow: 'hidden' },

  row:            { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 13, borderBottomWidth: 0.5, borderBottomColor: c.surfaceContainerHigh },
  rowLast:        { borderBottomWidth: 0 },
  rowDanger:      { borderBottomWidth: 0 },
  rowLeft:        { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowIcon:        { width: 32, height: 32, borderRadius: 10, backgroundColor: c.primaryFixed, alignItems: 'center', justifyContent: 'center' },
  rowLabel:       { fontSize: 14, color: c.text },
  rowRight:       { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowValue:       { fontSize: 13, color: c.textMuted },

  divider:        { height: 0.5, backgroundColor: c.surfaceContainerHigh, marginLeft: 58 },

  footer:         { textAlign: 'center', fontSize: 12, color: c.textMuted, marginTop: 8 },

  modalOverlay:   { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 32 },
  modalCard:      { width: '100%', borderRadius: 24, padding: 24 },
  modalTitle:     { fontSize: 17, fontWeight: '600', color: c.text, marginBottom: 16, textAlign: 'center' },
  modalInput:     { borderRadius: 12, padding: 14, fontSize: 15, marginBottom: 20 },
  modalBtns:      { flexDirection: 'row', gap: 10 },
  modalCancel:    { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', backgroundColor: c.surfaceContainerHigh },
  modalCancelText:{ fontSize: 14, fontWeight: '500' },
  modalSave:      { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  modalSaveText:  { fontSize: 14, fontWeight: '600' },
});