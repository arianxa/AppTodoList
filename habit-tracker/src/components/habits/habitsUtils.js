export const todayKey = () => new Date().toISOString().split('T')[0];

export const fmt = (d) => d.toISOString().split('T')[0];

export const calcDayPercent = (habits, logs, dateKey) => {
  if (!habits.length) return 0;
  const dayLog = logs?.[dateKey] ?? {};
  let done = 0;
  habits.forEach(h => {
    const v = dayLog[h.id];
    if (h.type === 'boolean' && v === true) done++;
    else if (h.type === 'counter' && (v || 0) >= (h.goal || 1)) done++;
    else if (h.type === 'mood' && v) done++;
  });
  return Math.round((done / habits.length) * 100);
};

export const calcStreak = (habits, logs) => {
  if (!habits.length || !logs) return 0;
  let streak = 0;
  const cursor = new Date();
  const tKey = todayKey();
  if (calcDayPercent(habits, logs, tKey) < 100) cursor.setDate(cursor.getDate() - 1);
  while (true) {
    const key = fmt(cursor);
    if (calcDayPercent(habits, logs, key) === 100) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
};

export const isHabitDone = (habit, value) => {
  if (habit.type === 'counter') return (value || 0) >= (habit.goal || 1);
  if (habit.type === 'mood') return !!value;
  return value === true;
};

export const getWeekDays = (referenceDate = new Date()) => {
  const labels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const d = new Date(referenceDate);
  const mondayOffset = (d.getDay() + 6) % 7;
  const monday = new Date(d);
  monday.setDate(d.getDate() - mondayOffset);
  return labels.map((label, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return {
      key: `${label}-${i}`,
      label,
      day: day.getDate(),
      dateKey: fmt(day),
      isToday: day.toDateString() === new Date().toDateString(),
    };
  });
};

export const getMonthDays = (year, month) => {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startOffset = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
  const days = [];
  for (let i = 0; i < startOffset; i++) days.push(null);
  for (let i = 1; i <= lastDay.getDate(); i++) days.push(new Date(year, month, i));
  return days;
};

export const DAY_NAMES_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const DAY_NAMES_FULL  = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export const MONTH_NAMES     = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];