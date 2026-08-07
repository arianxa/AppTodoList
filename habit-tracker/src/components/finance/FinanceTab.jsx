import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import { useFinanceContext } from '../../context/FinanceContext';
import { colors } from '../../theme/colors';
import { useSettings } from '../../context/SettingsContext';
import { getText } from '../../utils/i18n';
import { fmtMoney, txMonth, getLast6Months, MONTH_NAMES, getAllCategories } from './financeUtils';
import { 
  CategoryDetailModal, 
  QuickExpenseModal, 
  EditExpenseModal, 
  ReassignBudgetModal, 
  AddEditBudgetModal,
  DeleteConfirmModal,
  ReassignExpensesModal,
} from './FinanceModals';

const BAR_H = 70;
const DONUT_R = 50;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_R;
const DONUT_COLORS = [
  '#5B7B6F', '#C97B63', '#7B8FC9', '#C9A63E',
  '#A65B8F', '#5BA69E', '#C96B6B', '#8F7BC9', '#6BA6C9',
];
const BUDGETS_COLLAPSED_COUNT = 4;

export default function FinanceTab({ selectedMonth, onPrevMonth, onNextMonth, onEditTx }) {
  const { transactions, budgets, customCategories, addTransaction, editTransaction, addBudget, editBudget, deleteTransaction, deleteBudget, moveTransactionsCategory } = useFinanceContext();
  const { settings } = useSettings();
  const t = (key) => getText(key, settings.language);

  const allCats = useMemo(() => getAllCategories(customCategories), [customCategories]);
  const findCat = (id) => allCats.find(c => c.id === id) ?? allCats[allCats.length - 1];
  
  const [view, setView] = useState('mes');
  const [showAllBudgets, setShowAllBudgets] = useState(false);
  
  // Modales
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [selectedCategoryBudget, setSelectedCategoryBudget] = useState(null);
  const [deleteBudgetTarget, setDeleteBudgetTarget] = useState(null);
  const [deleteTxTarget, setDeleteTxTarget] = useState(null);
  const [deleteBudgetVisible, setDeleteBudgetVisible] = useState(false);
  const [deleteTxVisible, setDeleteTxVisible] = useState(false);
  const [reassignDeleteBudgetTarget, setReassignDeleteBudgetTarget] = useState(null);
  const [reassignExpensesVisible, setReassignExpensesVisible] = useState(false);

  const [addTxModalVisible, setAddTxModalVisible] = useState(false);
  const [selectedCatForAdd, setSelectedCatForAdd] = useState(null);
  const [editingTx, setEditingTxState] = useState(null);
  const [reassignFrom, setReassignFrom] = useState(null);
  const [budgetModalVisible, setBudgetModalVisible] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);

  // Cálculos de transacciones
  const monthTx = useMemo(() => transactions.filter(tx => txMonth(tx.date) === selectedMonth), [transactions, selectedMonth]);
  const monthExpenseTx = useMemo(() => monthTx.filter(tx => tx.type === 'gasto'), [monthTx]);
  const totalIncome  = useMemo(() => monthTx.filter(tx => tx.type === 'ingreso').reduce((s, tx) => s + tx.amount, 0), [monthTx]);
  const totalExpense = useMemo(() => monthExpenseTx.reduce((s, tx) => s + tx.amount, 0), [monthExpenseTx]);
  const balance = totalIncome - totalExpense;

  const spentByCategory = useMemo(() => {
    const map = {};
    monthExpenseTx.forEach(tx => { map[tx.category] = (map[tx.category] || 0) + tx.amount; });
    return map;
  }, [monthExpenseTx]);

  const totalBudget = budgets.reduce((s, b) => s + b.limit, 0);
  const available = totalIncome - totalBudget;
  const isBudgetOverIncome = available < 0;
  const distributedPct = totalIncome > 0 ? Math.round((totalBudget / totalIncome) * 100) : 0;

const categoryRows = useMemo(() => {
  return budgets.map(b => ({ ...b, hasBudget: true }));
}, [budgets]);
  const sortedCategoryRows = useMemo(() => {
    return [...categoryRows].sort((a, b) => {
      const spentA = spentByCategory[a.category] || 0;
      const spentB = spentByCategory[b.category] || 0;
      const overA = a.hasBudget && spentA > a.limit;
      const overB = b.hasBudget && spentB > b.limit;
      if (overA !== overB) return overA ? -1 : 1;
      const pctA = a.hasBudget && a.limit > 0 ? spentA / a.limit : 0;
      const pctB = b.hasBudget && b.limit > 0 ? spentB / b.limit : 0;
      return pctB - pctA;
    });
  }, [categoryRows, spentByCategory]);
const excludeIdsForBudget = useMemo(() => {
  const budgetedIds = budgets.map(b => b.category);
  const currentEditingCat = editingBudget?.category;
  return budgetedIds.filter(id => id !== currentEditingCat);
}, [budgets, editingBudget]);

  const visibleBudgetRows = showAllBudgets ? sortedCategoryRows : sortedCategoryRows.slice(0, BUDGETS_COLLAPSED_COUNT);

  const donutSegments = useMemo(() => {
    const entries = Object.entries(spentByCategory)
      .filter(([, amount]) => amount > 0)
      .map(([catId, amount]) => ({ catId, amount, cat: findCat(catId) }))
      .sort((a, b) => b.amount - a.amount);

    const top = entries.slice(0, 5);
    const restTotal = entries.slice(5).reduce((s, e) => s + e.amount, 0);
    const slices = [...top];
    if (restTotal > 0) slices.push({ catId: 'otros', amount: restTotal, cat: { label: 'Otros', emoji: '📦' } });

    let offset = 0;
    return slices.map(sl => {
      const pct = totalExpense > 0 ? sl.amount / totalExpense : 0;
      const dash = pct * DONUT_CIRCUMFERENCE;
      const seg = { ...sl, pct, dash, offset };
      offset += dash;
      return seg;
    });
  }, [spentByCategory, totalExpense, allCats]);

  const last6 = useMemo(() => getLast6Months(), []);
  const chartData = useMemo(() => last6.map(month => {
    const txs = transactions.filter(tx => txMonth(tx.date) === month);
    return {
      month,
      label: MONTH_NAMES[parseInt(month.slice(5, 7)) - 1],
      income:  txs.filter(tx => tx.type === 'ingreso').reduce((s, tx) => s + tx.amount, 0),
      expense: txs.filter(tx => tx.type === 'gasto').reduce((s, tx) => s + tx.amount, 0),
    };
  }), [transactions, last6]);

  const maxVal = Math.max(...chartData.map(d => Math.max(d.income, d.expense)), 1);
  const [year, month] = selectedMonth.split('-');
  const monthLabel = `${MONTH_NAMES[parseInt(month) - 1]} ${year}`;

  // Manejo de Borrado de Presupuesto
  const confirmDeleteBudgetInRow = (budget) => {
    setDeleteBudgetTarget(budget);
    setDeleteBudgetVisible(true);
  };

  const handleConfirmDeleteBudgetOnly = (budget) => {
    const target = budget || deleteBudgetTarget;
    if (target?.id) {
      deleteBudget(target.id);
    }
    setDeleteBudgetVisible(false);
    setDeleteBudgetTarget(null);
    setIsCategoryModalOpen(false);
  };

  const handleConfirmDeleteBudgetAndExpenses = (budget) => {
    const target = budget || deleteBudgetTarget;
    if (!target) return;

    const expensesToDelete = monthExpenseTx.filter(tx => tx.category === target.category);
    expensesToDelete.forEach(tx => deleteTransaction(tx.id));

    deleteBudget(target.id);

    setDeleteBudgetVisible(false);
    setDeleteBudgetTarget(null);
    setIsCategoryModalOpen(false);
  };

  // Cierre de Modales
  const closeDeleteBudgetModal = () => { setDeleteBudgetVisible(false); 
    // setDeleteBudgetTarget(null); 
  };
  const closeDeleteTxModal = () => { setDeleteTxVisible(false);
    //  setDeleteTxTarget(null);
     };
  const closeReassignExpenses = () => { setReassignExpensesVisible(false); 
    // setReassignDeleteBudgetTarget(null);
   };

  const openReassignExpenses = (budget) => {
    setReassignDeleteBudgetTarget(budget);
    setReassignExpensesVisible(true);
    setDeleteBudgetVisible(false);
  };

  const handleDeleteTx = (txOrId) => {
    const txId = typeof txOrId === 'object' ? txOrId?.id : txOrId;
    if (txId) deleteTransaction(txId);
    setEditingTxState(null);
  };

  const handleConfirmReassignExpenses = async (targetCategoryId) => {
    if (!reassignDeleteBudgetTarget || !targetCategoryId) return;
    await moveTransactionsCategory(reassignDeleteBudgetTarget.category, targetCategoryId);
    deleteBudget(reassignDeleteBudgetTarget.id);
    closeReassignExpenses();
    if (selectedCategoryBudget?.id === reassignDeleteBudgetTarget.id) {
      setIsCategoryModalOpen(false);
      setSelectedCategoryBudget(null);
    }
  };

  const prevMonth = (() => {
    const d = new Date(`${selectedMonth}-01`);
    d.setMonth(d.getMonth() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  })();

  const prevBalance = (() => {
    const txs = transactions.filter(tx => txMonth(tx.date) === prevMonth);
    const inc = txs.filter(tx => tx.type === 'ingreso').reduce((s, tx) => s + tx.amount, 0);
    const exp = txs.filter(tx => tx.type === 'gasto').reduce((s, tx) => s + tx.amount, 0);
    return inc - exp;
  })();
  const diffPct = prevBalance !== 0 ? Math.round(((balance - prevBalance) / Math.abs(prevBalance)) * 100) : null;

  const categoryModalTx = useMemo(() => {
    if (!selectedCategoryBudget) return [];
    return monthExpenseTx
      .filter(tx => tx.category === selectedCategoryBudget.category)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [selectedCategoryBudget, monthExpenseTx]);

  const reassignCandidates = useMemo(() => {
    if (!reassignFrom) return [];
    return budgets
      .filter(b => b.id !== reassignFrom.id)
      .map(b => {
        const spent = spentByCategory[b.category] || 0;
        const headroom = Math.max(0, b.limit - spent);
        return { ...b, headroom };
      })
      .filter(b => b.headroom > 0);
  }, [budgets, reassignFrom, spentByCategory]);

  // Handlers
  const handleOpenCategoryDetail = (budgetRow) => {
    setSelectedCategoryBudget(budgetRow);
    setIsCategoryModalOpen(true);
  };

  const handleDonutSegmentPress = (catId) => {
  if (catId === 'otros') return; // "Otros" agrupa varias categorías, no tiene detalle propio
  const budgetForCat = budgets.find(b => b.category === catId);
  if (budgetForCat) {
    handleOpenCategoryDetail(budgetForCat);
  } else {
    setSelectedCategoryBudget({ category: catId, hasBudget: false });
    setIsCategoryModalOpen(true);
  }
};

  const handleOpenAddTxModal = (catId) => {
    const budgetObj = budgets.find(b => b.category === catId);
    const spent = spentByCategory[catId] || 0;
    const catInfo = findCat(catId);
    const limit = budgetObj ? budgetObj.limit : 0;
    const avail = Math.max(0, limit - spent);
    setSelectedCatForAdd({ id: catId, label: catInfo.label, emoji: catInfo.emoji, limit, available: avail });
    setAddTxModalVisible(true);
  };

  const handleSaveCategoryTx = (amount, concept) => {
    addTransaction({
      amount,
      concept: concept || `Compra en ${selectedCatForAdd.label}`,
      category: selectedCatForAdd.id,
      date: new Date().toISOString(),
      type: 'gasto',
    });
    setAddTxModalVisible(false);
  };

const handleUpdateTx = ({ concept, amount, category }) => {
  editTransaction({ ...editingTx, concept, amount, ...(category ? { category } : {}) });
  setEditingTxState(null);
};

  const confirmDeleteTxInRow = (tx) => {
    setDeleteTxTarget(tx);
    setDeleteTxVisible(true);
  };

  const closeReassign = () => setReassignFrom(null);

  const handleConfirmReassign = (source, amount) => {
    editBudget({ ...reassignFrom, limit: reassignFrom.limit + amount });
    editBudget({ ...source, limit: source.limit - amount });
    closeReassign();
  };

  const handleOpenAddBudget = (catId = null) => {
    setEditingBudget(catId ? { category: catId, limit: 0 } : null);
    setBudgetModalVisible(true);
  };

  const handleOpenEditBudget = (budget) => {
    setEditingBudget(budget);
    setBudgetModalVisible(true);
  };

  const handleSaveBudget = (budgetData) => {
    if (editingBudget && editingBudget.id) {
      editBudget(budgetData);
    } else {
      addBudget(budgetData); 
    }
    setBudgetModalVisible(false);
  };

  return (
    <>
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
      {/* Header Selector */}
      <View style={s.filterHeader}>
        <View style={s.miniSegment}>
          <TouchableOpacity style={[s.miniBtn, view === 'mes' && s.miniBtnActive]} onPress={() => setView('mes')}>
            <Text style={[s.miniText, view === 'mes' && s.miniTextActive]}>Este mes</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.miniBtn, view === '6meses' && s.miniBtnActive]} onPress={() => setView('6meses')}>
            <Text style={[s.miniText, view === '6meses' && s.miniTextActive]}>6 meses</Text>
          </TouchableOpacity>
        </View>

        {view === 'mes' ? (
          <View style={s.monthSelectorInline}>
            <TouchableOpacity onPress={onPrevMonth} hitSlop={8}>
              <Ionicons name="chevron-back" size={16} color={colors.text} />
            </TouchableOpacity>
            <Text style={s.monthTextInline}>{monthLabel}</Text>
            <TouchableOpacity onPress={onNextMonth} hitSlop={8}>
              <Ionicons name="chevron-forward" size={16} color={colors.text} />
            </TouchableOpacity>
          </View>
        ) : (
          <Text style={s.periodLabelInline}>Semestre actual</Text>
        )}
      </View>

      {view === 'mes' ? (
        <>
          {/* Tarjeta de Balance */}
          <View style={s.balanceStrip}>
            <View style={s.balanceStripMain}>
              <Text style={s.balanceStripLbl}>Balance del mes</Text>
              <Text style={[s.balanceStripVal, { color: balance >= 0 ? colors.primary : '#BA1A1A' }]}>
                {balance >= 0 ? '+' : '-'}{fmtMoney(Math.abs(balance))}
              </Text>
              {diffPct !== null && (
                <Text style={s.balanceStripSub}>{diffPct >= 0 ? '↑' : '↓'} {Math.abs(diffPct)}% vs mes anterior</Text>
              )}
            </View>
            <View style={s.balanceStripSide}>
              <Text style={s.balanceStripSideLbl}>Ingresos</Text>
              <Text style={[s.balanceStripSideVal, { color: colors.primary }]}>+{fmtMoney(totalIncome)}</Text>
              <Text style={[s.balanceStripSideLbl, { marginTop: 6 }]}>Gastos</Text>
              <Text style={[s.balanceStripSideVal, { color: '#BA1A1A' }]}>-{fmtMoney(totalExpense)}</Text>
            </View>
          </View>

          {/* Estado de Presupuesto General */}
          {totalIncome > 0 ? (
            <View style={[s.availableStrip, isBudgetOverIncome && s.availableStripOver]}>
              <Text style={s.availableStripText}>
                {isBudgetOverIncome ? '⚠️ Presupuesto excedido' : t('unbudgeted')}:{' '}
                <Text style={{ fontWeight: '700', color: isBudgetOverIncome ? '#BA1A1A' : colors.primary }}>
                  {fmtMoney(Math.abs(available))}
                </Text>
                <Text style={{ color: colors.textMuted }}>
                  {isBudgetOverIncome ? ` por encima de tus ${fmtMoney(totalIncome)} de ingresos` : ` de ${fmtMoney(totalIncome)}`}
                </Text>
              </Text>
              <View style={s.progBg}>
                <View style={[s.progFill, { width: `${Math.min(100, distributedPct)}%`, backgroundColor: isBudgetOverIncome ? '#BA1A1A' : colors.primary }]} />
              </View>
            </View>
          ) : (
            <View style={s.availableStripEmpty}>
              <Text style={s.emptyTextSm}>Registra un ingreso este mes para ver cuánto tienes disponible.</Text>
            </View>
          )}

          {/* Gráfico Donut */}
          {donutSegments.length > 0 && (
            <View style={s.donutCard}>
              <Text style={s.sectionTitle}>¿En qué se va el dinero?</Text>
              <View style={s.donutWrap}>
            <Svg width={140} height={140} viewBox="0 0 140 140">
  <Circle cx="70" cy="70" r={DONUT_R} fill="none" stroke={colors.surfaceContainerHigh} strokeWidth="20" />
  {donutSegments.map((seg, i) => (
    <Circle
      key={seg.catId}
      cx="70" cy="70" r={DONUT_R}
      fill="none"
      stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
      strokeWidth="20"
      strokeDasharray={`${seg.dash} ${DONUT_CIRCUMFERENCE - seg.dash}`}
      strokeDashoffset={-seg.offset}
      transform="rotate(-90 70 70)"
      onPress={() => handleDonutSegmentPress(seg.catId)}
    />
  ))}
<SvgText x="70" y="68" textAnchor="middle" fontSize="16" fontWeight="700" fill="#BA1A1A">
  {`- ${fmtMoney(totalExpense)}`}
</SvgText>
<SvgText x="70" y="82" textAnchor="middle" fontSize="9" fill={colors.textMuted}>
  gastado
</SvgText>
<SvgText x="70" y="92" textAnchor="middle" fontSize="9" fill={colors.textMuted}>
  este mes
</SvgText>
</Svg>

       <View style={s.donutLegend}>
  {donutSegments.map((seg, i) => {
    const budgetForSeg = budgets.find(b => b.category === seg.catId);
    const isOverBudget = budgetForSeg && seg.amount > budgetForSeg.limit;
    return (
      <TouchableOpacity
        key={seg.catId}
        style={s.legendRow}
        onPress={() => handleDonutSegmentPress(seg.catId)}
      >
        <View style={[s.legendDotSm, { backgroundColor: DONUT_COLORS[i % DONUT_COLORS.length] }]} />
        <Text style={[s.legendName, isOverBudget && { color: '#BA1A1A', fontWeight: '600' }]} numberOfLines={1}>
          {seg.cat.emoji} {seg.cat.label}{isOverBudget ? ' ⚠️' : ''}
        </Text>
        <Text style={[s.legendPct, isOverBudget && { color: '#BA1A1A' }]}>{Math.round(seg.pct * 100)}%</Text>
      </TouchableOpacity>
    );
  })}
</View>
              </View>
            </View>
          )}

          {/* Presupuestos por categoría */}
          <View style={s.sectionHdr}>
            <Text style={s.sectionTitle}>Presupuestos por categoría</Text>
            <TouchableOpacity onPress={() => handleOpenAddBudget()}>
              <Text style={s.addLink}>+ Añadir</Text>
            </TouchableOpacity>
          </View>

          {sortedCategoryRows.length === 0 ? (
            <View style={[s.empty, { marginBottom: 16 }]}>
              <Text style={s.emptyEmoji}>📋</Text>
              <Text style={s.emptyText}>Sin presupuestos todavía.</Text>
            </View>
          ) : (
            <View style={{ marginBottom: 16 }}>
              {visibleBudgetRows.map(b => {
                const cat = findCat(b.category);
                const spent = spentByCategory[b.category] || 0;

             
                const rawPct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
                const fillPct = Math.min(100, rawPct);
                const overAmt = spent - b.limit;
                const isOver = overAmt > 0;

              return (
  <View key={b.id} style={[s.budgetRow, isOver && s.budgetRowOver]}>
    <TouchableOpacity
      onPress={() => handleOpenCategoryDetail(b)}
      onLongPress={() => confirmDeleteBudgetInRow(b)}
      delayLongPress={500}
      activeOpacity={0.7}
    >
      <View style={s.budgetHdr}>
  <View style={{ flex: 1 }}>
    <Text style={s.budgetName}>{cat.emoji} {cat.label}</Text>
    <Text style={[s.budgetAmts, isOver && s.overRedText]}>{fmtMoney(spent)} / {fmtMoney(b.limit)}</Text>
  </View>
</View>
      
      <View style={s.progBg}>
        <View style={[s.progFill, { width: `${fillPct}%`, backgroundColor: isOver ? '#BA1A1A' : (cat.color || colors.primary) }]} />
      </View>
      
      {isOver ? (
        <View style={s.overBadgeRow}>
          <Text style={s.overBadgeText}>⚠️ Excedido por {fmtMoney(overAmt)} ({rawPct}%)</Text>
        </View>
      ) : (
        <Text style={s.budgetSubText}>Quedan {fmtMoney(b.limit - spent)}</Text>
      )}
    </TouchableOpacity>

    {isOver && (
      <TouchableOpacity style={s.reassignLink} onPress={() => setReassignFrom(b)}>
        <Ionicons name="swap-horizontal" size={12} color={colors.primary} />
        <Text style={s.reassignLinkText}>Reajustar desde otra categoría</Text>
      </TouchableOpacity>
    )}
  </View>
);
              })}

       {sortedCategoryRows.length > BUDGETS_COLLAPSED_COUNT && (
  <TouchableOpacity onPress={() => setShowAllBudgets(!showAllBudgets)} style={s.showMoreBtn}>
    <Text style={s.showMoreText}>
      {showAllBudgets ? 'Ver menos' : `Ver todas (${sortedCategoryRows.length})`}
    </Text>
    <Ionicons name={showAllBudgets ? 'chevron-up' : 'chevron-down'} size={14} color={colors.primary} />
  </TouchableOpacity>
)}
<Text style={s.hint}>Mantén pulsado para eliminar un presupuesto</Text>
            </View>
          )}
        </>
      ) : (
        /* Gráfico 6 Meses */
        <View style={s.chartCard}>
          <View style={s.chartBars}>
            {chartData.map(d => {
              const iH = d.income > 0 ? Math.max(2, Math.round((d.income / maxVal) * BAR_H)) : 0;
              const eH = d.expense > 0 ? Math.max(2, Math.round((d.expense / maxVal) * BAR_H)) : 0;
              const isSelected = d.month === selectedMonth;
              return (
                <View key={d.month} style={s.barCol}>
                  <View style={s.barWrap}>
                    <View style={s.barPair}>
                      <View style={[s.barIncome, { height: iH, opacity: isSelected ? 1 : 0.5 }]} />
                      <View style={[s.barExpense, { height: eH, opacity: isSelected ? 1 : 0.5 }]} />
                    </View>
                  </View>
                  <Text style={[s.barLabel, isSelected && { color: colors.primary, fontWeight: '600' }]}>{d.label}</Text>
                </View>
              );
            })}
          </View>
          <View style={s.legend}>
            <View style={s.legendItem}><View style={[s.legendDot, { backgroundColor: colors.primary }]} /><Text style={s.legendText}>Ingresos</Text></View>
            <View style={s.legendItem}><View style={[s.legendDot, { backgroundColor: '#E8677A' }]} /><Text style={s.legendText}>Gastos</Text></View>
          </View>
        </View>
      )}

      {/* Lista de Transacciones */}
      <Text style={s.sectionTitle}>Transacciones de {MONTH_NAMES[parseInt(month) - 1]}</Text>
      {monthTx.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyEmoji}>💸</Text>
          <Text style={s.emptyText}>Sin transacciones este mes.</Text>
        </View>
      ) : (
        <View style={s.txWrap}>
       {monthTx.map((tx, idx) => {
  const cat = findCat(tx.category);
  const dateStr = new Date(tx.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  return (
    <TouchableOpacity
      key={tx.id}
      style={[s.txRow, idx === monthTx.length - 1 && { borderBottomWidth: 0 }]}
      onPress={() => setEditingTxState(tx)}
      onLongPress={() => confirmDeleteTxInRow(tx)}
      delayLongPress={500}
      activeOpacity={0.7}
    >
      <View style={[s.txIcon, { backgroundColor: tx.type === 'ingreso' ? colors.primaryFixed : colors.surfaceContainerHigh }]}>
        <Text style={{ fontSize: 15 }}>{cat.emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Text style={s.txName}>{tx.concept}</Text>
          {tx.recurring && <View style={s.fixedBadge}><Text style={s.fixedText}>fijo</Text></View>}
        </View>
        <Text style={s.txCat}>{cat.label} · {dateStr}</Text>
      </View>
      <Text style={tx.type === 'ingreso' ? s.txPos : s.txNeg}>
        {tx.type === 'ingreso' ? '+' : '-'}{fmtMoney(tx.amount)}
      </Text>
    </TouchableOpacity>
  );
})}
        </View>
      )}
      <Text style={s.hint}>Toca para editar · Mantén pulsado para eliminar</Text>

      {/* Modales */}
     <CategoryDetailModal
  visible={isCategoryModalOpen}
  categoryDetail={selectedCategoryBudget}
  cat={findCat(selectedCategoryBudget?.category)}
  spent={spentByCategory[selectedCategoryBudget?.category] || 0}
  categoryTx={categoryModalTx}
  onClose={() => {
    setIsCategoryModalOpen(false);
    setSelectedCategoryBudget(null);
  }}
  onEditBudget={(budget) => {
    setIsCategoryModalOpen(false);
    handleOpenEditBudget(budget || selectedCategoryBudget);
  }}
  onDeleteBudget={confirmDeleteBudgetInRow}
  onCreateBudget={(catId) => {
    setIsCategoryModalOpen(false);
    setSelectedCategoryBudget(null);
    handleOpenAddBudget(catId);
  }}
  onAddTx={(catId) => {
    setIsCategoryModalOpen(false);
    handleOpenAddTxModal(catId);
  }}
  onEditTx={(tx) => {
    setIsCategoryModalOpen(false);
      setSelectedCategoryBudget(null); 
    setEditingTxState(tx);
  }}
  onDeleteTx={handleDeleteTx}
  onReassignExpenses={handleConfirmReassignExpenses}
  categories={allCats}
  findCat={findCat}
/>
      <QuickExpenseModal
        visible={addTxModalVisible}
        category={selectedCatForAdd}
        onClose={() => setAddTxModalVisible(false)}
        onSave={handleSaveCategoryTx}
      />

      <ReassignBudgetModal
        visible={!!reassignFrom}
        reassignFrom={reassignFrom}
        candidates={reassignCandidates}
        findCat={findCat}
        onClose={closeReassign}
        onConfirm={handleConfirmReassign}
      />

<AddEditBudgetModal
    visible={budgetModalVisible}
    budget={editingBudget}
    available={available}
    excludeIds={excludeIdsForBudget}
    onClose={() => setBudgetModalVisible(false)}
    onSave={handleSaveBudget}
/>
      {/* Modal de Borrado de Presupuesto con aviso dinámico */}
      {deleteBudgetTarget && (() => {
        const catInfo = findCat(deleteBudgetTarget.category);
        const associatedTx = monthExpenseTx.filter(tx => tx.category === deleteBudgetTarget.category);
        const txCount = associatedTx.length;
        const totalSpentInCat = associatedTx.reduce((sum, tx) => sum + tx.amount, 0);

        return (
          <DeleteConfirmModal
            visible={deleteBudgetVisible}
            title={`Eliminar presupuesto de ${catInfo?.emoji || ''} ${catInfo?.label || ''}`}
            message={
              txCount > 0
                ? `Este presupuesto tiene ${txCount} gasto(s) asociado(s) este mes por un total de ${fmtMoney(totalSpentInCat)}.\n\n¿Qué deseas hacer con el presupuesto y sus transacciones?`
                : `¿Estás seguro de que deseas eliminar este presupuesto?`
            }
            onClose={closeDeleteBudgetModal}
            onConfirm={() => handleConfirmDeleteBudgetOnly(deleteBudgetTarget)}
            confirmLabel={txCount > 0 ? "Solo eliminar presupuesto" : "Eliminar"}
            onAlternative={txCount > 0 ? () => openReassignExpenses(deleteBudgetTarget) : undefined}
            alternativeLabel={txCount > 0 ? "Reasignar gastos" : undefined}
            onDeleteAll={txCount > 0 ? () => handleConfirmDeleteBudgetAndExpenses(deleteBudgetTarget) : undefined}
            deleteAllLabel={txCount > 0 ? "Eliminar presupuesto y gastos" : undefined}
          />
        );
      })()}

      <DeleteConfirmModal
        visible={deleteTxVisible}
        title="Eliminar gasto"
        message={`¿Seguro que quieres eliminar "${deleteTxTarget?.concept || 'este gasto'}"?`}
        onClose={closeDeleteTxModal}
        onConfirm={() => {
          handleDeleteTx(deleteTxTarget);
          closeDeleteTxModal();
        }}
      />

      <ReassignExpensesModal
        visible={reassignExpensesVisible}
        sourceCategory={reassignDeleteBudgetTarget?.category}
        txCount={reassignDeleteBudgetTarget ? monthExpenseTx.filter(tx => tx.category === reassignDeleteBudgetTarget.category).length : 0}
        categories={allCats.filter(cat => cat.id !== reassignDeleteBudgetTarget?.category)}
        findCat={findCat}
        onClose={closeReassignExpenses}
        onConfirm={handleConfirmReassignExpenses}
      />
    </ScrollView>

    {/* Fuera del ScrollView: al ser una vista superpuesta normal (no un
        <Modal> nativo), si viviera dentro del ScrollView heredaría su
        posición de scroll y se descolocaría según cuánto hubieras bajado
        antes de abrirlo. */}
    <EditExpenseModal
      visible={!!editingTx}
      tx={editingTx}
      onClose={() => setEditingTxState(null)}
      onSave={handleUpdateTx}
      onDelete={handleDeleteTx}
    />
    </>
  );
}

const s = StyleSheet.create({
  filterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, paddingHorizontal: 2 },
  miniSegment: { flexDirection: 'row', backgroundColor: colors.surfaceContainer, borderRadius: 10, padding: 3, gap: 2 },
  miniBtn: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
  miniBtnActive: { backgroundColor: colors.background },
  miniText: { fontSize: 12, color: colors.textMuted, fontWeight: '500' },
  miniTextActive: { color: colors.text, fontWeight: '600' },

  monthSelectorInline: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surfaceContainer, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 10 },
  monthTextInline: { fontSize: 12, fontWeight: '600', color: colors.text },
  periodLabelInline: { fontSize: 12, color: colors.textMuted, fontStyle: 'italic' },

  balanceStrip: { flexDirection: 'row', backgroundColor: colors.surfaceContainer, borderRadius: 16, padding: 14, marginBottom: 12, gap: 14 },
  balanceStripMain: { flex: 1.2 },
  balanceStripLbl: { fontSize: 10, color: colors.textMuted, marginBottom: 2 },
  balanceStripVal: { fontSize: 22, fontWeight: '700' },
  balanceStripSub: { fontSize: 10, color: colors.textMuted, marginTop: 2 },
  balanceStripSide: { flex: 1, justifyContent: 'center' },
  balanceStripSideLbl: { fontSize: 9, color: colors.textMuted },
  balanceStripSideVal: { fontSize: 13, fontWeight: '600' },

  availableStrip: { marginBottom: 16, backgroundColor: colors.surfaceContainer, borderRadius: 14, padding: 12 },
  availableStripOver: { backgroundColor: '#FDF2F2', borderWidth: 1, borderColor: '#F8D7DA' },
  availableStripText: { fontSize: 12, color: colors.textMuted, marginBottom: 6 },
  availableStripEmpty: { backgroundColor: colors.surfaceContainer, borderRadius: 14, padding: 12, marginBottom: 16 },
  emptyTextSm: { fontSize: 12, color: colors.textMuted },

  donutCard: { backgroundColor: colors.surfaceContainer, borderRadius: 18, padding: 14, marginBottom: 16 },
  donutWrap: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 8 },
  donutLegend: { flex: 1, gap: 6 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 2 },
  legendRowActive: { backgroundColor: colors.surfaceContainerHigh, borderRadius: 8, paddingHorizontal: 4 },
  legendDotSm: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  legendName: { fontSize: 11, color: colors.text, flex: 1 },
  legendPct: { fontSize: 11, color: colors.textMuted },

  sectionHdr: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 8 },
  addLink: { fontSize: 13, color: colors.primary, fontWeight: '600' },
  addLinkSm: { fontSize: 12, color: colors.primary, fontWeight: '600' },

  progBg: { height: 6, backgroundColor: colors.surfaceContainerHigh, borderRadius: 3, overflow: 'hidden', marginTop: 6 },
  progFill: { height: '100%', borderRadius: 3 },

  budgetRow: { backgroundColor: colors.surfaceContainer, borderRadius: 14, padding: 13, marginBottom: 8 },
  budgetRowOver: { backgroundColor: '#FDF2F2', borderWidth: 1, borderColor: '#F8D7DA' },
  budgetHdr: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  budgetName: { fontSize: 13, fontWeight: '500', color: colors.text },
  budgetAmts: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  budgetSubText: { fontSize: 10, color: colors.textMuted, marginTop: 4 },

  overRedText: { color: '#BA1A1A', fontWeight: '700' },
  overBadgeRow: { marginTop: 4 },
  overBadgeText: { fontSize: 11, color: '#BA1A1A', fontWeight: '600' },

  reassignLink: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  reassignLinkText: { fontSize: 11, color: colors.primary, fontWeight: '600' },

  showMoreBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 10 },
  showMoreText: { fontSize: 12, color: colors.primary, fontWeight: '600' },

  chartCard: { backgroundColor: colors.surfaceContainer, borderRadius: 18, padding: 14, marginBottom: 16, overflow: 'hidden' },
  chartBars: { flexDirection: 'row', alignItems: 'flex-end', height: BAR_H + 20, gap: 4, marginBottom: 6 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barWrap: { width: '100%', flexDirection: 'column', justifyContent: 'flex-end', height: BAR_H },
  barPair: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3, height: BAR_H },
  barIncome: { width: 7, borderRadius: 3, backgroundColor: colors.primary },
  barExpense: { width: 7, borderRadius: 3, backgroundColor: '#E8677A' },
  barLabel: { fontSize: 9, color: colors.textMuted },
  legend: { flexDirection: 'row', gap: 14, marginTop: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { fontSize: 11, color: colors.textMuted },

  txWrap: { backgroundColor: colors.surfaceContainer, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 8 },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: colors.surfaceContainerHigh },
  txContent: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  txIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  txName: { fontSize: 13, fontWeight: '500', color: colors.text },
  txCat: { fontSize: 11, color: colors.textMuted },
  txPos: { fontSize: 13, fontWeight: '600', color: colors.primary },
  txNeg: { fontSize: 13, fontWeight: '600', color: '#BA1A1A' },
  fixedBadge: { backgroundColor: colors.surfaceContainerHigh, borderRadius: 8, paddingHorizontal: 5, paddingVertical: 1 },
  fixedText: { fontSize: 9, color: colors.textMuted },

  empty: { alignItems: 'center', paddingVertical: 24 },
  emptyEmoji: { fontSize: 32, marginBottom: 8 },
  emptyText: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
  hint: { fontSize: 11, color: colors.textMuted, textAlign: 'center', marginTop: 4 },
});