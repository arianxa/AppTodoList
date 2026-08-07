// context/CategoryPickerModalContext.js
//
// El modal de "gestionar/crear categoría" ahora vive UNA sola vez, montado
// en la raíz de la app (ver App.js) — nunca dentro de otro <Modal> (TxModal,
// BudgetModal, EditExpenseModal...). Así se evita el bug de que, al ocultar
// el modal padre (visible=false) para que no choquen dos <Modal> nativos a
// la vez, se desmonte también el selector de categorías con él (esto pasa
// de forma inmediata en web, y de forma menos predecible en nativo).
//
// CategoryPicker ya no monta su propio <Modal>: solo llama a open(...) de
// aquí, pasando los datos que necesita el modal global.

import React, { createContext, useContext, useState, useCallback } from 'react';

const CategoryPickerModalContext = createContext(null);

export function CategoryPickerModalProvider({ children }) {
  // null cuando está cerrado. Si no, { view: 'manage'|'create', selected,
  // onSelect, excludeIngresos, excludeIds, onClose }
  const [config, setConfig] = useState(null);

  const open = useCallback((cfg) => setConfig(cfg), []);

  const close = useCallback(() => {
    setConfig((prev) => {
      prev?.onClose?.();
      return null;
    });
  }, []);

  const switchView = useCallback((view) => {
    setConfig((prev) => (prev ? { ...prev, view } : prev));
  }, []);

  return (
    <CategoryPickerModalContext.Provider value={{ config, open, close, switchView }}>
      {children}
    </CategoryPickerModalContext.Provider>
  );
}

export function useCategoryPickerModal() {
  const ctx = useContext(CategoryPickerModalContext);
  if (!ctx) {
    throw new Error('useCategoryPickerModal debe usarse dentro de <CategoryPickerModalProvider>');
  }
  return ctx;
}