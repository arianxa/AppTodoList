export const TX_CATEGORIES = [
  { id: 'alimentacion', label: 'Alimentación', emoji: '🛒', color: '#8A9A84' },
  { id: 'vivienda',     label: 'Vivienda',     emoji: '🏠', color: '#A89070' },
  { id: 'transporte',   label: 'Transporte',   emoji: '🚌', color: '#7A8FA6' },
  { id: 'ocio',         label: 'Ocio',         emoji: '🎭', color: '#9A8AB0' },
  { id: 'salud',        label: 'Salud',        emoji: '💊', color: '#B5897A' },
  { id: 'ropa',         label: 'Ropa',         emoji: '👕', color: '#7A9E8A' },
  { id: 'suscripciones',label: 'Suscripciones',emoji: '📱', color: '#C4A882' },
  { id: 'ingresos',     label: 'Ingresos',     emoji: '💼', color: '#53624F' },
  { id: 'otro',         label: 'Otro',         emoji: '📌', color: '#8A9EAA' },
];

export const MONTH_NAMES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

export const fmtMoney = (n) => {
  const abs = Math.abs(Number(n) || 0);
  return abs >= 1000
    ? `${(abs / 1000).toFixed(1).replace('.0', '')}k€`
    : `${abs % 1 === 0 ? abs : abs.toFixed(2)}€`;
};

export const txMonth = (iso) => iso?.slice(0, 7) ?? '';

export const currentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

export const getLast6Months = () =>
  Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (5 - i));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

export const GOAL_EMOJIS = ['🎯','🌍','💻','🏠','🚗','✈️','💍','📚','🎸','🌿','👶','🐾'];// Parseo consistente de cantidades: coma como decimal, sin puntos de miles
export const parseAmount = (input) => {
  if (!input) return 0;
  const cleaned = String(input).replace(/\./g, '').replace(',', '.');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
};

// Todas las categorías: fijas + personalizadas del usuario
 export const getAllCategories = (customCategories = [], hiddenCategories = []) => {
   const fixed = TX_CATEGORIES.slice(0, -1).filter(c => !hiddenCategories.includes(c.id));
   const otro = TX_CATEGORIES[TX_CATEGORIES.length - 1];
  return [...fixed, ...customCategories, otro]; // "otro" nunca se puede ocultar
 };

// Meses entre fromMonth (exclusive) y toMonth (inclusive)
export const monthsBetween = (fromMonth, toMonth) => {
  const result = [];
  const d = new Date(`${fromMonth}-01`);
  d.setMonth(d.getMonth() + 1);
  const end = new Date(`${toMonth}-01`);
  while (d <= end) {
    result.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    d.setMonth(d.getMonth() + 1);
  }
  return result;
};