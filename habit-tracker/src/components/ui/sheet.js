// components/ui/Sheet.js
//
// Hoja modal reutilizable para toda la app (Finanzas, Hábitos, Tareas,
// Libros...). Lleva incorporado:
//   - El padding inferior correcto según el móvil (insets.bottom), para
//     que nunca quede contenido escondido detrás de la barra de
//     navegación de Android o el "home indicator" de iOS.
//   - Comportamiento de teclado correcto en ambas plataformas.
//   - Cerrar tocando fuera, y evitar que un toque dentro de la hoja
//     "atraviese" y cierre el modal sin querer.
//
// CÓMO USARLO (sustituye tu <Modal>...</Modal> completo por esto):
//
//   import Sheet from '../../components/ui/Sheet';
//
//   <Sheet visible={visible} onClose={onClose}>
//     <View style={m.header}>...</View>
//     <TextInput ... />
//     ...
//   </Sheet>
//
// Ya no hace falta que cada modal traiga su propio Modal, KeyboardAvoidingView,
// TouchableWithoutFeedback, Pressable ni cálculo de insets — todo eso vive
// aquí una sola vez.

import React from 'react';
import {
  Modal, View, StyleSheet, KeyboardAvoidingView, Platform,
  TouchableWithoutFeedback, Keyboard, Pressable, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function Sheet({
  visible,
  onClose,
  children,
  backgroundColor = '#FAF5F0',
  maxHeightPct = '90%',
  scrollable = true,
}) {
  const insets = useSafeAreaInsets();

  const Content = scrollable ? ScrollView : View;
  const contentProps = scrollable
    ? { showsVerticalScrollIndicator: false, keyboardShouldPersistTaps: 'handled' }
    : {};

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={s.overlay}
      >
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={StyleSheet.absoluteFill} />
        </TouchableWithoutFeedback>

        <View style={s.container} pointerEvents="box-none">
          <Pressable
            style={[
              s.sheet,
              {
                backgroundColor,
                maxHeight: maxHeightPct,
                paddingBottom: Math.max(20, insets.bottom + 12),
              },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <Content {...contentProps}>
              {children}
            </Content>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  container: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
});