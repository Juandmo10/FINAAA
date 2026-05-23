/**
 * storage.js — CRUD y persistencia en localStorage para Fina
 */

const KEYS = {
  transactions: 'fina_transactions',
  goals: 'fina_goals',
  budgets: 'fina_budgets',
  settings: 'fina_settings',
};

/** Categorías de egreso (id = icono SVG en icons.js) */
export const EXPENSE_CATEGORIES = [
  { id: 'alimentacion', name: 'Alimentación', color: '#F87171' },
  { id: 'transporte', name: 'Transporte', color: '#60A5FA' },
  { id: 'entretenimiento', name: 'Entretenimiento', color: '#A78BFA' },
  { id: 'salud', name: 'Salud', color: '#4ADE80' },
  { id: 'servicios', name: 'Servicios', color: '#FCD34D' },
  { id: 'ropa', name: 'Ropa', color: '#FB923C' },
  { id: 'vivienda', name: 'Vivienda', color: '#38BDF8' },
  { id: 'educacion', name: 'Educación', color: '#C084FC' },
  { id: 'bienestar', name: 'Bienestar', color: '#F472B6' },
  { id: 'deudas', name: 'Deudas', color: '#EF4444' },
  { id: 'regalos', name: 'Regalos', color: '#EC4899' },
  { id: 'otros', name: 'Otros', color: '#8884A0' },
];

/** Categorías de ingreso */
export const INCOME_CATEGORIES = [
  { id: 'salario', name: 'Salario', color: '#4ADE80' },
  { id: 'freelance', name: 'Freelance', color: '#60A5FA' },
  { id: 'inversiones', name: 'Inversiones', color: '#A78BFA' },
  { id: 'bono', name: 'Bono/Regalo', color: '#FCD34D' },
  { id: 'otros_ingreso', name: 'Otros ingresos', color: '#8884A0' },
];

/** Monedas soportadas */
export const CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'Dólar estadounidense' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'CRC', symbol: '₡', name: 'Colón costarricense' },
  { code: 'MXN', symbol: '$', name: 'Peso mexicano' },
  { code: 'COP', symbol: '$', name: 'Peso colombiano' },
  { code: 'PEN', symbol: 'S/', name: 'Sol peruano' },
  { code: 'ARS', symbol: '$', name: 'Peso argentino' },
  { code: 'GTQ', symbol: 'Q', name: 'Quetzal guatemalteco' },
  { code: 'PAB', symbol: 'B/.', name: 'Balboa panameño' },
];

const DEFAULT_SETTINGS = {
  name: '',
  currency: 'USD',
  currencySymbol: '$',
  onboarded: false,
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function uuid() {
  return crypto.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// ——— Settings ———
export function getSettings() {
  return { ...DEFAULT_SETTINGS, ...read(KEYS.settings, DEFAULT_SETTINGS) };
}

export function saveSettings(settings) {
  write(KEYS.settings, { ...getSettings(), ...settings });
}

// ——— Transactions ———
export function getTransactions() {
  return read(KEYS.transactions, []);
}

export function saveTransactions(list) {
  write(KEYS.transactions, list);
}

export function addTransaction(tx) {
  const list = getTransactions();
  list.unshift({ ...tx, id: tx.id || uuid(), createdAt: tx.createdAt || new Date().toISOString() });
  saveTransactions(list);
  return list[0];
}

export function updateTransaction(id, data) {
  const list = getTransactions().map((t) => (t.id === id ? { ...t, ...data } : t));
  saveTransactions(list);
  return list.find((t) => t.id === id);
}

export function deleteTransaction(id) {
  const list = getTransactions().filter((t) => t.id !== id);
  saveTransactions(list);
}

// ——— Goals ———
export function getGoals() {
  return read(KEYS.goals, []);
}

export function saveGoals(list) {
  write(KEYS.goals, list);
}

export function addGoal(goal) {
  const list = getGoals();
  const g = {
    contributions: [],
    currentAmount: 0,
    ...goal,
    id: goal.id || uuid(),
    createdAt: goal.createdAt || new Date().toISOString(),
  };
  list.unshift(g);
  saveGoals(list);
  return g;
}

export function updateGoal(id, data) {
  const list = getGoals().map((g) => (g.id === id ? { ...g, ...data } : g));
  saveGoals(list);
  return list.find((g) => g.id === id);
}

export function deleteGoal(id) {
  saveGoals(getGoals().filter((g) => g.id !== id));
}

export function addContribution(goalId, amount, note = '') {
  const list = getGoals();
  const idx = list.findIndex((g) => g.id === goalId);
  if (idx === -1) return null;
  const contribution = { amount: Number(amount), date: new Date().toISOString(), note };
  list[idx].contributions = list[idx].contributions || [];
  list[idx].contributions.push(contribution);
  list[idx].currentAmount = (list[idx].currentAmount || 0) + Number(amount);
  saveGoals(list);
  return list[idx];
}

// ——— Budgets ———
export function getBudgets() {
  return read(KEYS.budgets, {});
}

export function saveBudgets(budgets) {
  write(KEYS.budgets, budgets);
}

// ——— Utilidades de categoría ———
export function getCategoryMeta(categoryId, type = 'expense') {
  const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return list.find((c) => c.id === categoryId || c.name === categoryId) || list[list.length - 1];
}

export function getAllExpenseCategoryIds() {
  return EXPENSE_CATEGORIES.map((c) => c.id);
}

// ——— Filtros por fecha ———
export function filterByMonth(transactions, year, month) {
  return transactions.filter((t) => {
    const d = new Date(t.date);
    return d.getFullYear() === year && d.getMonth() === month;
  });
}

export function sumByType(transactions, type) {
  return transactions.filter((t) => t.type === type).reduce((s, t) => s + Number(t.amount), 0);
}

export function getMonthStats(year, month) {
  const txs = filterByMonth(getTransactions(), year, month);
  const income = sumByType(txs, 'income');
  const expense = sumByType(txs, 'expense');
  return { income, expense, balance: income - expense, savings: income - expense, transactions: txs };
}

export function getLast6MonthsStats() {
  const now = new Date();
  const result = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const stats = getMonthStats(d.getFullYear(), d.getMonth());
    result.push({
      label: d.toLocaleDateString('es-PA', { month: 'short' }),
      year: d.getFullYear(),
      month: d.getMonth(),
      ...stats,
    });
  }
  return result;
}

export function getTopExpenseCategory(transactions) {
  const map = {};
  transactions.filter((t) => t.type === 'expense').forEach((t) => {
    map[t.category] = (map[t.category] || 0) + Number(t.amount);
  });
  let top = null;
  let max = 0;
  const total = Object.values(map).reduce((a, b) => a + b, 0);
  Object.entries(map).forEach(([cat, amt]) => {
    if (amt > max) {
      max = amt;
      top = cat;
    }
  });
  if (!top) return null;
  return { category: top, amount: max, percent: total ? (max / total) * 100 : 0 };
}

// ——— Export / Import ———
export function exportAllData() {
  return {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    transactions: getTransactions(),
    goals: getGoals(),
    budgets: getBudgets(),
    settings: getSettings(),
  };
}

export function importAllData(data) {
  if (!data || typeof data !== 'object') throw new Error('Archivo inválido');
  if (data.transactions) saveTransactions(data.transactions);
  if (data.goals) saveGoals(data.goals);
  if (data.budgets) saveBudgets(data.budgets);
  if (data.settings) saveSettings(data.settings);
}

export function clearAllData() {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
}

/** Datos de ejemplo tras onboarding */
export function seedDemoData() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();

  const demoTx = [
    { type: 'income', amount: 2500, category: 'salario', description: 'Salario mensual', date: new Date(y, m, 1).toISOString() },
    { type: 'expense', amount: 85.5, category: 'alimentacion', description: 'Supermercado', date: new Date(y, m, 3).toISOString() },
    { type: 'expense', amount: 45, category: 'transporte', description: 'Gasolina', date: new Date(y, m, 5).toISOString() },
    { type: 'expense', amount: 120, category: 'servicios', description: 'Internet + luz', date: new Date(y, m, 7).toISOString() },
    { type: 'income', amount: 350, category: 'freelance', description: 'Proyecto freelance', date: new Date(y, m, 10).toISOString() },
    { type: 'expense', amount: 32, category: 'entretenimiento', description: 'Cine', date: new Date(y, m, 12).toISOString() },
    { type: 'expense', amount: 200, category: 'vivienda', description: 'Renta parcial', date: new Date(y, m, 14).toISOString() },
    { type: 'expense', amount: 28, category: 'salud', description: 'Farmacia', date: new Date(y, m, 16).toISOString() },
  ];

  demoTx.forEach((t) => addTransaction({ ...t, id: uuid(), createdAt: new Date().toISOString() }));

  const deadline = new Date(y, m + 8, 1);
  addGoal({
    name: 'Fondo de emergencia',
    icon: 'emergency',
    targetAmount: 5000,
    currentAmount: 1200,
    deadline: deadline.toISOString(),
    description: '6 meses de gastos',
    contributions: [
      { amount: 400, date: new Date(y, m - 2, 15).toISOString(), note: 'Ahorro inicial' },
      { amount: 400, date: new Date(y, m - 1, 15).toISOString(), note: '' },
      { amount: 400, date: new Date(y, m, 5).toISOString(), note: '' },
    ],
  });

  addGoal({
    name: 'Viaje a la playa',
    icon: 'travel',
    targetAmount: 1500,
    currentAmount: 680,
    deadline: new Date(y, m + 4, 1).toISOString(),
    description: 'Vacaciones familiares',
    contributions: [
      { amount: 200, date: new Date(y, m - 1, 1).toISOString(), note: '' },
      { amount: 280, date: new Date(y, m, 1).toISOString(), note: '' },
      { amount: 200, date: new Date(y, m, 10).toISOString(), note: '' },
    ],
  });

  const budgets = {};
  ['alimentacion', 'transporte', 'entretenimiento', 'servicios', 'vivienda'].forEach((cat) => {
    budgets[cat] = { limit: cat === 'vivienda' ? 800 : cat === 'alimentacion' ? 400 : 200, enabled: true };
  });
  saveBudgets(budgets);

  // Mes anterior para comparativas
  const prevM = m === 0 ? 11 : m - 1;
  const prevY = m === 0 ? y - 1 : y;
  [
    { type: 'income', amount: 2400, category: 'salario', description: 'Salario', date: new Date(prevY, prevM, 1).toISOString() },
    { type: 'expense', amount: 320, category: 'alimentacion', description: 'Comida', date: new Date(prevY, prevM, 8).toISOString() },
    { type: 'expense', amount: 180, category: 'transporte', description: 'Transporte', date: new Date(prevY, prevM, 12).toISOString() },
  ].forEach((t) => addTransaction({ ...t, id: uuid(), createdAt: new Date().toISOString() }));
}
