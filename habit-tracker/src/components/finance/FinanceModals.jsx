import React, { useState, useMemo, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Modal, TextInput, KeyboardAvoidingView, Platform, Pressable, Keyboard, TouchableWithoutFeedback,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { fmtMoney, parseAmount } from './financeUtils';
import CategoryPicker from './CategoryPicker';
import { useKeyboardOffset, useKeyboardVisible } from '../../hooks/useKeyboardOffset';

// ── 1. Modales de Confirmación / Alerta (Centro de la pantalla) ──────────

export function DeleteConfirmModal({
  visible,
  title,
  message,
  onClose,
  onConfirm,
  onAlternative,
  alternativeLabel,
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={m.centerOverlay}>
          <Pressable style={m.centerCard} onPress={(e) => e.stopPropagation()}>
            <Text style={m.alertTitle}>{title}</Text>
            <Text style={m.modalMessage}>{message}</Text>

            {/* Botones de acción situados en la parte inferior */}
            <View style={m.alertActions}>
              {onAlternative && alternativeLabel ? (
                <TouchableOpacity style={m.secondaryBtn} onPress={onAlternative}>
                  <Text style={m.secondaryBtnText}>{alternativeLabel}</Text>
                </TouchableOpacity>
              ) : null}

              <View style={m.alertRowBtns}>
                <TouchableOpacity style={m.cancelBtn} onPress={onClose}>
                  <Text style={m.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity style={m.deleteBtnAlert} onPress={onConfirm}>
                  <Ionicons name="trash-outline" size={16} color="#FFF" />
                  <Text style={m.deleteTextAlert}>Eliminar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Pressable>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

export function ReassignExpensesModal({
  visible,
  sourceCategory,
  txCount,
  categories,
  findCat,
  onClose,
  onConfirm,
}) {
  const [targetId, setTargetId] = useState('');

  React.useEffect(() => {
    if (visible) setTargetId('');
  }, [visible]);

  const source = findCat(sourceCategory);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={m.centerOverlay}>
          <Pressable style={m.centerCard} onPress={(e) => e.stopPropagation()}>
            <Text style={m.alertTitle}>Reasignar gastos</Text>
            <Text style={m.modalMessage}>
              {`Mover ${txCount} gasto(s) desde ${source?.label || 'esta categoría'} a otra categoría.`}
            </Text>

            <Text style={m.label}>Categoría destino</Text>
            <ScrollView style={{ maxHeight: 180, marginBottom: 16 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={{ gap: 8 }}>
                {categories.map((cat) => {
                  const isSelected = targetId === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[rm.candidateChip, isSelected && rm.candidateChipActive]}
                      onPress={() => setTargetId(cat.id)}
                    >
                      <Text style={[rm.candidateText, isSelected && { color: colors.primary, fontWeight: '700' }]}>
                        {cat.emoji} {cat.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            {/* Botones inferiores */}
            <View style={m.alertRowBtns}>
              <TouchableOpacity style={m.cancelBtn} onPress={onClose}>
                <Text style={m.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[m.saveButtonAlert, !targetId && { opacity: 0.4 }]}
                onPress={() => onConfirm(targetId)}
                disabled={!targetId}
              >
                <Text style={m.saveTextAlert}>Mover gastos</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

// Helper para renderizar tanto iconos de Ionicons como Emojis
function CategoryIcon({ cat, size = 16, color = colors.text }) {
  if (!cat) return null;
  if (cat.icon) {
    return <Ionicons name={cat.icon} size={size} color={color} style={{ marginRight: 6 }} />;
  }
  return <Text style={{ fontSize: size - 2, marginRight: 6 }}>{cat.emoji || '📁'}</Text>;
}

// ── 2. Modales de Formulario / Edición (Bottom Sheets) ────────────────────

export function AddEditBudgetModal({ visible, budget, available, excludeIds = [], onClose, onSave }) {
  const insets = useSafeAreaInsets();
  const [selectedCatId, setSelectedCatId] = useState('');
  const [limitInput, setLimitInput] = useState('');
  // Mientras el CategoryPicker interno está abierto, ocultamos DE VERDAD
  // (visible=false) el <Modal> exterior en vez de solo taparlo con opacity,
  // para que nunca haya dos <Modal> nativos presentados a la vez.
  const [isCategoryPickerOpen, setIsCategoryPickerOpen] = useState(false);

  React.useEffect(() => {
    if (visible) {
      if (budget) {
        setSelectedCatId(budget.category || budget.categoryId || '');
        setLimitInput(String(budget.limit || ''));
      } else {
        setSelectedCatId('');
        setLimitInput('');
      }
    } else {
      setIsCategoryPickerOpen(false);
    }
  }, [visible, budget]);

  const numericLimit = useMemo(() => parseAmount(limitInput), [limitInput]);
  
  const maxAllowed = useMemo(() => {
    return budget ? available + (budget.limit || 0) : available;
  }, [budget, available]);

  const hasNoMargin = maxAllowed <= 0;
  const isOverLimit = numericLimit > maxAllowed;
  const isValid = numericLimit > 0 && selectedCatId !== '' && !isOverLimit && !hasNoMargin;

  const handleSave = () => {
    if (!isValid || isOverLimit || hasNoMargin) return;
    onSave({
      ...(budget || {}),
      category: selectedCatId,
      limit: numericLimit,
    });
  };

  return (
    <Modal visible={visible && !isCategoryPickerOpen} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        style={m.sheetOverlay}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={m.sheetContainer}>
            <Pressable style={[m.sheetCard, { paddingBottom: Math.max(20, insets.bottom + 12) }]} onPress={(e) => e.stopPropagation()}>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View style={m.header}>
                  <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Text style={m.cancelText}>Cancelar</Text>
                  </TouchableOpacity>
                  <Text style={m.headerTitle}>{budget ? 'Editar presupuesto' : 'Nuevo presupuesto'}</Text>
                  <TouchableOpacity 
                    onPress={handleSave} 
                    disabled={!isValid}
                    style={{ opacity: isValid ? 1 : 0.3 }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Text style={m.saveText}>Guardar</Text>
                  </TouchableOpacity>
                </View>

                <View style={[m.infoStrip, hasNoMargin && { backgroundColor: '#FCEBEB' }]}>
                  <Text style={[m.infoStripText, hasNoMargin && { color: '#BA1A1A' }]}>
                    {hasNoMargin 
                      ? `Sin ingresos disponibles (${fmtMoney(maxAllowed)})`
                      : `Disponible para asignar: ${fmtMoney(maxAllowed)}`
                    }
                  </Text>
                </View>

                <CategoryPicker
                  selected={selectedCatId}
                  onSelect={setSelectedCatId}
                  excludeIngresos={true}
                  excludeIds={excludeIds}
                  onToggleModal={(isOpen) => setIsCategoryPickerOpen(isOpen)}
                />

                <Text style={m.label}>Límite mensual (€)</Text>
                <TextInput
                  style={[m.input, (isOverLimit || hasNoMargin) && numericLimit > 0 && { borderWidth: 1, borderColor: '#BA1A1A' }]}
                  value={limitInput}
                  onChangeText={setLimitInput}
                  keyboardType="decimal-pad"
                  placeholder={hasNoMargin ? "No hay saldo disponible" : `Máx. ${fmtMoney(maxAllowed)}`}
                  placeholderTextColor="#A0908C"
                  editable={!hasNoMargin}
                />

                {isOverLimit && !hasNoMargin ? (
                  <View style={m.warningBox}>
                    <Text style={m.warningText}>
                      ⚠️ Superas tu saldo disponible por {fmtMoney(numericLimit - maxAllowed)}
                    </Text>
                  </View>
                ) : null}
              </ScrollView>
            </Pressable>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ── Detalle de categoría ────────────────────────────────
export function CategoryDetailModal({
  visible, categoryDetail, cat, spent, categoryTx,
  onClose, onEditBudget, onDeleteBudget, onCreateBudget, onAddTx, onEditTx, onDeleteTx,
  onReassignExpenses, categories, findCat,
}) {
  if (!categoryDetail) return <Modal visible={false} />;

  const [deleteBudgetConfirm, setDeleteBudgetConfirm] = useState(false);
  const [deleteTxConfirm, setDeleteTxConfirm] = useState(null);
  const [reassignVisible, setReassignVisible] = useState(false);

  const hasBudget = categoryDetail.hasBudget !== false && categoryDetail.limit != null;
  const pct = hasBudget ? Math.min(100, Math.round((spent / categoryDetail.limit) * 100)) : 0;
  const over = hasBudget && spent > categoryDetail.limit;
  const overAmount = hasBudget ? spent - categoryDetail.limit : 0;
  const txCount = categoryTx.length;

  const handleConfirmDeleteBudget = () => {
    onDeleteBudget?.(categoryDetail);
    setDeleteBudgetConfirm(false);
  };

  const handleCancelDeleteBudget = () => {
    setDeleteBudgetConfirm(false);
  };

  const handleDeleteTxConfirmed = () => {
    if (deleteTxConfirm) {
      onDeleteTx?.(deleteTxConfirm);
      setDeleteTxConfirm(null);
    }
  };

  const handleCancelDeleteTx = () => {
    setDeleteTxConfirm(null);
  };

  const handleReassignConfirm = (targetCategoryId) => {
    if (targetCategoryId) {
      onReassignExpenses?.(categoryDetail.category, targetCategoryId);
    }
    setDeleteBudgetConfirm(false);
    setReassignVisible(false);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={d.overlay}>
        <View style={d.sheet}>
          <View style={d.topBar}>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={colors.textMuted} />
            </TouchableOpacity>
            
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <CategoryIcon cat={cat} size={18} color={colors.text} />
              <Text style={d.topTitle}>{cat?.label || 'Categoría'}</Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {hasBudget ? (
                <>
                  <TouchableOpacity
                    onPress={() => { onEditBudget?.(categoryDetail); onClose(); }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="pencil" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setDeleteBudgetConfirm(true)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="trash-outline" size={18} color="#BA1A1A" />
                  </TouchableOpacity>
                </>
              ) : (
                onCreateBudget && (
                  <TouchableOpacity
                    onPress={() => onCreateBudget(categoryDetail.category)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
                  </TouchableOpacity>
                )
              )}
            </View>
          </View>

          <View style={d.summary}>
            <Text style={d.summaryLbl}>Gastado este mes</Text>
            {hasBudget ? (
              <>
                <Text style={[d.summaryVal, { color: over ? '#BA1A1A' : colors.primary }]}>
                  {fmtMoney(spent)}{' '}
                  <Text style={{ fontSize: 13, fontWeight: '400', color: colors.textMuted }}>de {fmtMoney(categoryDetail.limit)}</Text>
                </Text>
                <View style={d.progBg}>
                  <View style={[d.progFill, { width: `${pct}%`, backgroundColor: over ? '#BA1A1A' : (cat?.color || colors.primary) }]} />
                </View>
                {over && <Text style={d.overText}>⚠️ Has superado tu límite por {fmtMoney(overAmount)}</Text>}
              </>
            ) : (
              <>
                <Text style={[d.summaryVal, { color: colors.text }]}>{fmtMoney(spent)}</Text>
                <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>Sin presupuesto asignado a esta categoría</Text>
              </>
            )}
          </View>

          <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {categoryTx.length === 0 ? (
              <View style={d.empty}>
                <Text style={d.emptyText}>Sin gastos en esta categoría este mes.</Text>
              </View>
            ) : (
              <View style={d.txWrap}>
                {categoryTx.map(tx => {
                  const dateStr = new Date(tx.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
                  return (
              <TouchableOpacity 
  key={tx.id} 
  style={d.txRow} 
  onPress={() => onEditTx?.(tx)} // Tocar la fila abre la edición (donde ya se puede borrar)
>
  <View style={{ flex: 1 }}>
    <Text style={d.txName}>{tx.concept}</Text>
    <Text style={d.txDate}>{dateStr}</Text>
  </View>
  <Text style={d.txNeg}>-{fmtMoney(tx.amount)}</Text>
  <Ionicons name="chevron-forward" size={14} color={colors.textMuted} style={{ marginLeft: 6 }} />
</TouchableOpacity>
                  );
                })}
              </View>
            )}
          </ScrollView>

          <TouchableOpacity style={d.addBtn} onPress={() => onAddTx?.(categoryDetail.category)}>
            <Ionicons name="add" size={18} color={colors.onPrimary} />
            <Text style={d.addBtnText}>Añadir gasto en {cat?.label || 'categoría'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <DeleteConfirmModal
        visible={deleteBudgetConfirm}
        title="Eliminar presupuesto"
        message={`¿Seguro que quieres eliminar el presupuesto de ${cat?.label || 'esta categoría'}?`}
        onClose={handleCancelDeleteBudget}
        onConfirm={handleConfirmDeleteBudget}
        onAlternative={txCount > 0 && categories && findCat ? () => setReassignVisible(true) : undefined}
        alternativeLabel={txCount > 0 && categories && findCat ? 'Reasignar gastos' : undefined}
      />

      <DeleteConfirmModal
        visible={!!deleteTxConfirm}
        title="Eliminar gasto"
        message={`¿Seguro que quieres borrar "${deleteTxConfirm?.concept || 'este gasto'}" de ${fmtMoney(deleteTxConfirm?.amount || 0)}?`}
        onClose={handleCancelDeleteTx}
        onConfirm={handleDeleteTxConfirmed}
      />

      {onReassignExpenses && categories && findCat && (
        <ReassignExpensesModal
          visible={reassignVisible}
          sourceCategory={categoryDetail.category}
          txCount={txCount}
          categories={categories.filter(catItem => catItem.id !== categoryDetail.category)}
          findCat={findCat}
          onClose={() => setReassignVisible(false)}
          onConfirm={handleReassignConfirm}
        />
      )}
    </Modal>
  );
}

// ── Añadir gasto rápido en una categoría ────────────────
export function QuickExpenseModal({ visible, category, onClose, onSave }) {
  const insets = useSafeAreaInsets();
  const [amountInput, setAmountInput] = useState('');
  const [conceptInput, setConceptInput] = useState('');

  React.useEffect(() => {
    if (visible) { setAmountInput(''); setConceptInput(''); }
  }, [visible]);

  const numericAmount = useMemo(() => parseAmount(amountInput), [amountInput]);
  const overAmount = useMemo(() => {
    if (!category) return 0;
    return numericAmount > category.available ? numericAmount - category.available : 0;
  }, [numericAmount, category]);

  const handleSave = () => {
    if (numericAmount <= 0) return;
    onSave(numericAmount, conceptInput.trim());
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        style={m.sheetOverlay}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={m.sheetContainer}>
            <Pressable style={[m.sheetCard, { paddingBottom: Math.max(20, insets.bottom + 12) }]} onPress={(e) => e.stopPropagation()}>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View style={m.header}>
                  <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Text style={m.cancelText}>Cancelar</Text>
                  </TouchableOpacity>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <CategoryIcon cat={category} size={16} color="#2A201E" />
                    <Text style={m.headerTitle}>{category?.label}</Text>
                  </View>
                  <TouchableOpacity onPress={handleSave} disabled={numericAmount <= 0} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Text style={[m.saveText, numericAmount <= 0 && m.saveDisabled]}>Guardar</Text>
                  </TouchableOpacity>
                </View>

                {category && (
                  <View style={m.infoStrip}>
                    <Text style={m.infoStripText}>Disponible: {fmtMoney(category.available)} de {fmtMoney(category.limit)}</Text>
                  </View>
                )}

                <Text style={m.label}>Cantidad (€)</Text>
                <TextInput style={m.input} value={amountInput} onChangeText={setAmountInput} keyboardType="decimal-pad" placeholder="0" placeholderTextColor="#A0908C" autoFocus />

                <Text style={m.label}>Concepto (opcional)</Text>
                <TextInput
                  style={m.input}
                  value={conceptInput}
                  onChangeText={setConceptInput}
                  placeholder={`Ej: Compra en ${category?.label?.toLowerCase() || 'esta categoría'}`}
                  placeholderTextColor="#A0908C"
                />

                {overAmount > 0 && (
                  <View style={m.warningBox}>
                    <Text style={m.warningText}>⚠️ Te pasarías por {fmtMoney(overAmount)}</Text>
                  </View>
                )}
              </ScrollView>
            </Pressable>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ── Editar / eliminar una transacción ───────────────────
// Ya NO usa <Modal> de React Native: en Android, <Modal> abre una ventana
// Dialog aparte que no coopera bien con el teclado. Al ser una vista
// superpuesta normal (position: absolute), vive en la misma ventana que el
// resto de la pantalla.
// Con edgeToEdgeEnabled (app.json + Expo SDK 54), Android ya no redimensiona
// ni desplaza sola la ventana al aparecer el teclado, y el módulo Keyboard
// de RN (keyboardDidShow) deja de reportar un alto fiable (siempre 0) — es
// un problema conocido de esta combinación. react-native-safe-area-context
// 5.x sí recibe el alto del teclado a través de los insets del sistema
// (useSafeAreaInsets().bottom aumenta cuando el teclado está visible), así
// que usamos ese valor —con el alto de useKeyboardOffset como respaldo para
// iOS— en vez de depender del módulo Keyboard. El booleano de
// useKeyboardVisible (basado en el propio evento, no en su alto, que sí se
// dispara bien) decide CUÁNDO aplicar ese hueco: si se aplicara siempre,
// insets.bottom (el margen de la barra de navegación en reposo) dejaría un
// hueco permanente entre la hoja y el borde de la pantalla.
export function EditExpenseModal({ visible, tx, onClose, onSave, onDelete }) {
  const insets = useSafeAreaInsets();
  const kbHeightFallback = useKeyboardOffset();
  const isKeyboardVisible = useKeyboardVisible();
  const extraBottomSpace = Math.max(insets.bottom, kbHeightFallback);
  const [editConcept, setEditConcept] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [deleteExpenseConfirm, setDeleteExpenseConfirm] = useState(false);

  React.useEffect(() => {
    if (visible && tx) {
      setEditConcept(tx.concept || '');
      setEditAmount(String(tx.amount || ''));
      setEditCategory(tx.category || 'otro');
    }
    if (!visible) {
      setDeleteExpenseConfirm(false);
    }
  }, [visible, tx]);

  if (!visible) return null;

  const handleSave = () => {
    const parsed = parseAmount(editAmount);
    if (isNaN(parsed) || parsed <= 0) return;
    onSave({ concept: editConcept.trim() || tx.concept, amount: parsed, category: editCategory });
  };

  const confirmDelete = () => {
    setDeleteExpenseConfirm(true);
  };

  return (
    <View style={m.fakeModalOverlay} pointerEvents="box-none">
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={StyleSheet.absoluteFill} />
      </TouchableWithoutFeedback>

      <View style={m.sheetContainer} pointerEvents="box-none">
        <Pressable
          style={[
            m.sheetCard,
            isKeyboardVisible
              ? { paddingBottom: 20, marginBottom: Math.max(20, extraBottomSpace) }
              : { paddingBottom: Math.max(20, insets.bottom + 12) },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={m.header}>
              <TouchableOpacity onPress={() => { setDeleteExpenseConfirm(false); onClose(); }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={m.cancelText}>Cancelar</Text>
              </TouchableOpacity>
              <Text style={m.headerTitle}>Editar gasto</Text>
              <TouchableOpacity onPress={handleSave} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={m.saveText}>Guardar</Text>
              </TouchableOpacity>
            </View>

            {/* DEBUG TEMPORAL — quitar después de calibrar */}
            <Text style={{ backgroundColor: 'yellow', color: 'red', fontWeight: 'bold', padding: 4, marginBottom: 8 }}>
              DEBUG insets.bottom={insets.bottom} kbFallback={kbHeightFallback} visible={String(isKeyboardVisible)}
            </Text>

            <Text style={m.label}>Concepto</Text>
            <TextInput style={m.input} value={editConcept} onChangeText={setEditConcept} placeholder="Ej: Compra del super" placeholderTextColor="#A0908C" />

            <Text style={m.label}>Cantidad (€)</Text>
            <TextInput style={m.input} value={editAmount} onChangeText={setEditAmount} keyboardType="decimal-pad" placeholder="0" placeholderTextColor="#A0908C" />

            {tx?.type === 'gasto' && (
              <CategoryPicker
                selected={editCategory}
                onSelect={setEditCategory}
                excludeIngresos={true}
              />
            )}

            <TouchableOpacity style={m.deleteBtnSheet} onPress={confirmDelete}>
              <Ionicons name="trash-outline" size={16} color="#BA1A1A" />
              <Text style={m.deleteTextSheet}>Eliminar gasto</Text>
            </TouchableOpacity>
          </ScrollView>
        </Pressable>
      </View>

      <DeleteConfirmModal
        visible={deleteExpenseConfirm}
        title="Eliminar gasto"
        message={`¿Seguro que quieres eliminar "${tx?.concept || 'este gasto'}"?`}
        onClose={() => setDeleteExpenseConfirm(false)}
        onConfirm={() => {
          setDeleteExpenseConfirm(false);
          onDelete?.(tx);
        }}
      />
    </View>
  );
}

// ── Reajustar presupuesto excedido ──────────────────────
export function ReassignBudgetModal({ visible, reassignFrom, candidates, findCat, onClose, onConfirm }) {
  const insets = useSafeAreaInsets();
  const [reassignSource, setReassignSource] = useState(null);
  const [reassignAmount, setReassignAmount] = useState('');

  React.useEffect(() => {
    if (visible) { setReassignSource(null); setReassignAmount(''); }
  }, [visible]);

  const reassignParsed = parseAmount(reassignAmount);
  const valid = reassignFrom && reassignSource && reassignParsed > 0 && reassignParsed <= reassignSource.headroom;

  const handleConfirm = () => {
    if (!valid) return;
    onConfirm(reassignSource, reassignParsed);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        style={m.sheetOverlay}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={m.sheetContainer}>
            <Pressable style={[m.sheetCard, { paddingBottom: Math.max(20, insets.bottom + 12) }]} onPress={(e) => e.stopPropagation()}>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View style={m.header}>
                  <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Text style={m.cancelText}>Cancelar</Text>
                  </TouchableOpacity>
                  <Text style={m.headerTitle}>Reajustar presupuesto</Text>
                  <TouchableOpacity onPress={handleConfirm} disabled={!valid} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Text style={[m.saveText, !valid && m.saveDisabled]}>Guardar</Text>
                  </TouchableOpacity>
                </View>

                {reassignFrom && (
                  <View style={m.infoStrip}>
                    <Text style={m.infoStripText}>
                      Añadiendo dinero al límite de {findCat(reassignFrom.category).label}
                    </Text>
                  </View>
                )}

                <Text style={m.label}>Sacar de</Text>
                {candidates.length === 0 ? (
                  <Text style={{ fontSize: 12, color: colors.textMuted, marginBottom: 14 }}>
                    Ninguna otra categoría tiene margen libre este mes.
                  </Text>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }} keyboardShouldPersistTaps="handled">
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {candidates.map(b => {
                        const cat = findCat(b.category);
                        const isSel = reassignSource?.id === b.id;
                        return (
                          <TouchableOpacity
                            key={b.id}
                            style={[rm.candidateChip, isSel && rm.candidateChipActive]}
                            onPress={() => setReassignSource(b)}
                          >
                            <CategoryIcon cat={cat} size={14} color={isSel ? colors.primary : colors.text} />
                            <Text style={[rm.candidateText, isSel && { color: colors.primary }]}>{cat.label}</Text>
                            <Text style={rm.candidateHeadroom}>{fmtMoney(b.headroom)} libres</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                )}

                {reassignSource && (
                  <>
                    <Text style={m.label}>Cantidad a mover (€)</Text>
                    <TextInput
                      style={m.input}
                      value={reassignAmount}
                      onChangeText={setReassignAmount}
                      keyboardType="decimal-pad"
                      placeholder={`Máx. ${fmtMoney(reassignSource.headroom)}`}
                      placeholderTextColor="#A0908C"
                    />
                    {reassignParsed > reassignSource.headroom && (
                      <View style={m.warningBox}>
                        <Text style={m.warningText}>Esa categoría solo tiene {fmtMoney(reassignSource.headroom)} libres</Text>
                      </View>
                    )}
                  </>
                )}
              </ScrollView>
            </Pressable>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ── Estilos ──────────────────────────────────────────────
const d = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  topTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  summary: { marginBottom: 16 },
  summaryLbl: { fontSize: 10, color: colors.textMuted, marginBottom: 2 },
  summaryVal: { fontSize: 22, fontWeight: '700' },
  progBg: { height: 6, backgroundColor: colors.surfaceContainerHigh, borderRadius: 3, overflow: 'hidden', marginTop: 6 },
  progFill: { height: '100%', borderRadius: 3 },
  overText: { fontSize: 11, color: '#BA1A1A', fontWeight: '600', marginTop: 6 },
  empty: { alignItems: 'center', paddingVertical: 24 },
  emptyText: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
  txWrap: { backgroundColor: colors.surfaceContainer, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 8 },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: colors.surfaceContainerHigh },
  txName: { fontSize: 13, fontWeight: '500', color: colors.text },
  txDate: { fontSize: 11, color: colors.textMuted },
  txNeg: { fontSize: 13, fontWeight: '600', color: '#BA1A1A' },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 13, marginTop: 12 },
  addBtnText: { color: colors.onPrimary, fontSize: 14, fontWeight: '600' },
});

const m = StyleSheet.create({
  // Estilos para modales de centro (Alertas / Confirmación)
  centerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  centerCard: { backgroundColor: '#FAF5F0', borderRadius: 24, padding: 20, width: '100%', maxWidth: 340 },
  alertTitle: { fontSize: 17, fontWeight: '700', color: '#2A201E', marginBottom: 8, textAlign: 'center' },
  alertActions: { marginTop: 8 },
  alertRowBtns: { flexDirection: 'row', gap: 10, marginTop: 10 },
  cancelBtn: { flex: 1, backgroundColor: '#EFE6DF', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  cancelBtnText: { color: '#524340', fontSize: 14, fontWeight: '600' },
  deleteBtnAlert: { flex: 1, backgroundColor: '#BA1A1A', borderRadius: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  deleteTextAlert: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  saveButtonAlert: { flex: 1, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  saveTextAlert: { color: colors.onPrimary, fontSize: 14, fontWeight: '600' },

  // Estilos para Bottom Sheets (Formularios / Edición)
  sheetOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheetContainer: { flex: 1, justifyContent: 'flex-end' },
  sheetCard: { backgroundColor: '#FAF5F0', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '85%' },
  // Overlay que sustituye a <Modal> en formularios con teclado: al ser una
  // vista normal (no una ventana Dialog aparte de Android), KeyboardAvoidingView
  // sí funciona de forma fiable dentro de ella.
  fakeModalOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
    zIndex: 999,
    elevation: 999,
  },
  
  // Elementos internos
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#2A201E' },
  cancelText: { fontSize: 15, color: '#75605C' },
  saveText: { fontSize: 15, fontWeight: '600', color: '#2A201E' },
  saveDisabled: { opacity: 0.3 },
  infoStrip: { backgroundColor: '#EFE6DF', borderRadius: 12, paddingVertical: 10, alignItems: 'center', marginBottom: 16 },
  infoStripText: { fontSize: 13, color: '#524340', fontWeight: '500' },
  label: { fontSize: 12, color: '#524340', marginBottom: 6 },
  input: { backgroundColor: '#EFE6DF', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#2A201E', marginBottom: 14 },
  warningBox: { backgroundColor: '#FCEBEB', borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 2 },
  warningText: { color: '#BA1A1A', fontSize: 13, fontWeight: '600' },
  deleteBtnSheet: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, marginTop: 4 },
  deleteTextSheet: { color: '#BA1A1A', fontSize: 13, fontWeight: '600' },
  modalMessage: { color: '#524340', fontSize: 14, lineHeight: 20, marginBottom: 14, textAlign: 'center' },
  secondaryBtn: { backgroundColor: '#EFE6DF', borderRadius: 12, paddingVertical: 11, paddingHorizontal: 16, alignItems: 'center', marginBottom: 6 },
  secondaryBtnText: { color: '#524340', fontSize: 13, fontWeight: '600' },
});

const rm = StyleSheet.create({
  candidateChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#EFE6DF', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  candidateChipActive: { backgroundColor: '#DDEBD5' },
  candidateText: { fontSize: 12, color: '#524340', fontWeight: '500' },
  candidateHeadroom: { fontSize: 9, color: '#75605C', marginLeft: 2 },
});