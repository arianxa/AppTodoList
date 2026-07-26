const translations = {
  // Pantallas principales
  settings: { es: 'Ajustes', en: 'Settings' },
  finance: { es: 'Finanzas', en: 'Finance' },
  habits: { es: 'Hábitos', en: 'Habits' },
  tasks: { es: 'Tareas', en: 'Tasks' },
  books: { es: 'Biblioteca', en: 'Library' },
  stats: { es: 'Estadísticas', en: 'Statistics' },
  week: { es: 'Calendario', en: 'Calendar' },
  home: { es: 'Inicio', en: 'Home' },

  // Tabs de Finance (NUEVO)
  summary: { es: 'Resumen', en: 'Summary' },
  budgetsTab: { es: 'Presupuestos', en: 'Budgets' },
  debtsAndGoals: { es: 'Deudas y Metas', en: 'Debts & Goals' },

  // Encabezados
  dailySummary: { es: 'RESUMEN DEL DÍA', en: 'DAILY SUMMARY' },
  thisWeek: { es: 'Esta semana', en: 'This week' },
  viewAll: { es: 'Ver todo', en: 'View all' },
  viewLess: { es: 'Ver menos', en: 'View less' },
  habitsToday: { es: 'Hábitos de hoy', en: 'Habits today' },
  habitsThisDay: { es: 'Hábitos de este día', en: 'Habits for this day' },
  readingNow: { es: '📖 LEYENDO', en: '📖 READING' },
  monthlyBalance: { es: 'Balance del mes', en: 'Monthly balance' },
  organizeDay: { es: 'Organiza tu día', en: 'Organize your day' },
  focusTasks: { es: 'Completa tus tareas con enfoque', en: 'Complete your tasks with focus' },
  myLibrary: { es: 'Mi biblioteca', en: 'My library' },
  readingProgress: { es: 'Progreso de lectura', en: 'Reading progress' },
  yourCollection: { es: 'Tu colección', en: 'Your collection' },
  last7Days: { es: 'Últimos 7 días', en: 'Last 7 days' },
  habitsLast30: { es: 'Hábitos — últimos 30 días', en: 'Habits — last 30 days' },

  // Finance — nuevo (NUEVO)
  editTransaction: { es: 'Editar transacción', en: 'Edit transaction' },
  availableToDistribute: { es: 'Disponible para repartir', en: 'Available to distribute' },
  alreadyBudgeted: { es: 'Ya presupuestado', en: 'Already budgeted' },
  remainingAfter: { es: 'Quedarían', en: 'Would remain' },
  unbudgeted: { es: 'Sin presupuestar', en: 'Unbudgeted' },

  // Acciones comunes
  cancel: { es: 'Cancelar', en: 'Cancel' },
  save: { es: 'Guardar', en: 'Save' },
  create: { es: 'Crear', en: 'Create' },
  edit: { es: 'Editar', en: 'Edit' },
  delete: { es: 'Eliminar', en: 'Delete' },
  new: { es: 'Nuevo', en: 'New' },

  // Hábitos
  newHabit: { es: 'Nuevo hábito', en: 'New habit' },
  editHabit: { es: 'Editar hábito', en: 'Edit habit' },
  deleteHabit: { es: 'Eliminar hábito', en: 'Delete habit' },
  deleteHabitConfirm: { es: '¿Quieres eliminar este hábito?', en: 'Are you sure you want to delete this habit?' },

  // Tareas
  newTask: { es: 'Nueva tarea', en: 'New task' },
  editTask: { es: 'Editar tarea', en: 'Edit task' },
  deleteTask: { es: 'Eliminar tarea', en: 'Delete task' },
  newCategory: { es: 'Nueva categoría', en: 'New category' },
  editCategory: { es: 'Editar categoría', en: 'Edit category' },
  deleteCategory: { es: 'Eliminar categoría', en: 'Delete category' },
  deleteCategoryConfirm: { es: '¿Seguro que quieres eliminar esta categoría?', en: 'Are you sure you want to delete this category?' },

  // Finanzas
  newTransaction: { es: 'Nueva transacción', en: 'New transaction' },
  newBudget: { es: 'Nuevo presupuesto', en: 'New budget' },
  editBudget: { es: 'Editar presupuesto', en: 'Edit budget' },
  newDebt: { es: 'Nueva deuda', en: 'New debt' },
  editDebt: { es: 'Editar deuda', en: 'Edit debt' },
  newGoal: { es: 'Nuevo objetivo', en: 'New goal' },
  editGoal: { es: 'Editar objetivo', en: 'Edit goal' },

  // Libros
  newBook: { es: 'Nuevo libro', en: 'New book' },
  editBook: { es: 'Editar libro', en: 'Edit book' },
  deleteBook: { es: 'Eliminar libro', en: 'Delete book' },
  deleteBookConfirm: { es: 'Eliminar libro', en: 'Delete book' },
  deleteBookCollection: { es: '🗑️ Eliminar libro de la colección', en: '🗑️ Delete book from collection' },
};

export function getText(key, language = 'es') {
  return translations[key]?.[language] ?? translations[key]?.es ?? key;
}