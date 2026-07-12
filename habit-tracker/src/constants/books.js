import { colors } from '../theme/colors';

export const STATUSES = [
  { id: 'leyendo',     label: 'Leyendo',     emoji: '📖', color: colors.primary },
  { id: 'leido',       label: 'Leído',       emoji: '✅', color: '#5DCAA5' },
  { id: 'quiero_leer', label: 'Por leer',    emoji: '🔖', color: '#EF9F27' },
];

export const COVER_COLORS = [
  '#8A9A84','#A89070','#7A8FA6','#B5897A',
  '#9A8AB0','#7A9E8A','#C4A882','#8A9EAA',
];

export const FILTERS = ['Todos', 'Leyendo', 'Por leer', 'Leídos', 'Favoritos'];

// Reemplaza esto con tu clave real de Google Cloud
export const GOOGLE_BOOKS_API_KEY = 'AIzaSyC9oOy7-Y61Oxh-3hN7eMHsANAh4gVLfUg';