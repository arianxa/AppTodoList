import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

// En Android, <Modal> abre su propia ventana (un Dialog) que NO hereda el
// windowSoftInputMode de la Activity, así que KeyboardAvoidingView no
// funciona de forma fiable dentro de un Modal ahí. Este hook escucha el
// teclado directamente y devuelve su alto actual, para empujar la hoja
// hacia arriba a mano (marginBottom: kbHeight) en vez de confiar en KAV.
export function useKeyboardOffset() {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'android' ? 'keyboardDidShow' : 'keyboardWillShow';
    const hideEvent = Platform.OS === 'android' ? 'keyboardDidHide' : 'keyboardWillHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setHeight(e.endCoordinates?.height ?? 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => setHeight(0));

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return height;
}

// Con edgeToEdgeEnabled en Android (Expo SDK 54+), el alto que reporta
// keyboardDidShow es 0 de forma fiable (bug conocido de esa combinación),
// pero el evento en sí sí se dispara. Este hook solo mira si el teclado
// está visible o no (sin fiarse del alto), para poder decidir cuándo
// aplicar la compensación calculada a partir de los insets del sistema.
export function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'android' ? 'keyboardDidShow' : 'keyboardWillShow';
    const hideEvent = Platform.OS === 'android' ? 'keyboardDidHide' : 'keyboardWillHide';

    const showSub = Keyboard.addListener(showEvent, () => setVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setVisible(false));

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return visible;
}