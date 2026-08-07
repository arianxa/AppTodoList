import PHRASES from '../data/phrases';

const FALLBACK_PHRASES = ['Hoy también cuenta, aunque sea un poco.'];

// Día del año (1-366), estable durante todo el día en la zona horaria local del dispositivo.
function getDayOfYear(date) {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date - start;
  return Math.floor(diff / 86400000);
}

/**
 * Devuelve siempre la misma frase durante un mismo día, y cambia
 * automáticamente al día siguiente. Cuando se acaban las frases del
 * banco, vuelve a empezar por la primera (ciclo infinito) — no hace
 * falta añadir frases nuevas nunca, aunque cuantas más haya, menos
 * se notará la repetición.
 */
export function getDailyPhrase() {
  const list = Array.isArray(PHRASES) && PHRASES.length > 0 ? PHRASES : FALLBACK_PHRASES;
  const dayIndex = getDayOfYear(new Date());
  return list[dayIndex % list.length];
}