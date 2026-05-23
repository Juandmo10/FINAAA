/**
 * app.js — Lógica principal, navegación y UI de Fina
 */

import {
  getSettings, saveSettings, getTransactions, addTransaction, updateTransaction,
  deleteTransaction, getGoals, addGoal, updateGoal, deleteGoal, addContribution,
  getBudgets, saveBudgets, filterByMonth, getMonthStats, getLast6MonthsStats,
  getTopExpenseCategory, exportAllData, importAllData, clearAllData,
  EXPENSE_CATEGORIES, INCOME_CATEGORIES, CURRENCIES, getCategoryMeta, uuid,
} from './storage.js';

import { initOnboarding } from './onboarding.js';

import {
  getGoalStatus, getDeadlineLabel, getProgressGradientClass, getGoalsSummary,
  getProjectionMessage, getMonthlyContributionRate,
} from './goals.js';

import { renderBarChart, renderDonutChart } from './charts.js';

import {
  iconSvg, iconHtml, mountIcon, resolveIconId,
  statusIconId, GOAL_ICON_IDS,
} from './icons.js';

// ——— Estado global ———
const state = {
  screen: 'home',
  txFilter: 'all',
  txMonth: new Date().getMonth(),
  txYear: new Date().getFullYear(),
  analysisMonth: new Date().getMonth(),
  analysisYear: new Date().getFullYear(),
  searchOpen: false,
  searchQuery: '',
  editingTx: null,
  editingGoal: null,
  sheetType: null,
  sortAnalysis: { col: 'category', dir: 1 },
};

/** Normaliza icono de objetivo (compatibilidad con datos antiguos con emoji) */
function getGoalIcon(goal) {
  if (goal.icon) return resolveIconId(goal.icon);
  if (goal.emoji) return resolveIconId(goal.emoji);
  return 'target';
}

// ——— Utilidades ———
function $(sel, root = document) { return root.querySelector(sel); }
function $$(sel, root = document) { return [...root.querySelectorAll(sel)]; }

function formatMoney(amount, compact = false) {
  const s = getSettings();
  const sym = s.currency === 'PAB' ? 'B/.' : s.currencySymbol;
  const n = Number(amount) || 0;
  const opts = compact
    ? { minimumFractionDigits: 0, maximumFractionDigits: 0 }
    : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  const formatted = Math.abs(n).toLocaleString('en-US', opts);
  const sign = n < 0 ? '-' : '';
  return `${sign}${sym}${formatted}`;
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('es-PA', { hour: '2-digit', minute: '2-digit' });
}

function formatDateGroup(iso) {
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  const diff = (today - target) / (1000 * 60 * 60 * 24);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Ayer';
  return d.toLocaleDateString('es-PA', { weekday: 'short', day: 'numeric', month: 'short' });
}

function formatDateLong(iso) {
  return new Date(iso).toLocaleDateString('es-PA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function getGreeting() {
  const h = new Date().getHours();
  const name = getSettings().name || 'amigo';
  let period = 'Buenas noches';
  let iconId = 'moon';
  if (h < 12) { period = 'Buenos días'; iconId = 'sun'; }
  else if (h < 19) { period = 'Buenas tardes'; iconId = 'cloud-sun'; }
  return { text: `${period}, ${name}`, iconId };
}

function renderGreeting() {
  const g = getGreeting();
  const el = $('#greeting');
  if (!el) return;
  el.innerHTML = `${iconHtml(g.iconId, { size: 20, className: 'greeting-icon' })}<span>${g.text}</span>`;
}

function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }

function animateCount(el, target, duration = 800) {
  if (!el) return;
  const start = 0;
  const startTime = performance.now();
  const isNegative = target < 0;
  const absTarget = Math.abs(target);
  function frame(now) {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const val = start + (absTarget - start) * eased;
    el.textContent = formatMoney(isNegative ? -val : val);
    if (t < 1) requestAnimationFrame(frame);
    else el.textContent = formatMoney(target);
  }
  requestAnimationFrame(frame);
}

// ——— Toasts ———
function showToast(message, type = 'info') {
  const container = $('#toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('toast--visible'));
  setTimeout(() => {
    toast.classList.remove('toast--visible');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ——— Navegación ———
function navigate(screen) {
  state.screen = screen;
  $$('.screen').forEach((s) => s.classList.remove('screen--active'));
  const el = $(`#screen-${screen}`);
  if (el) {
    el.classList.add('screen--active');
    el.querySelectorAll('.fade-in').forEach((node, i) => {
      node.style.animationDelay = `${i * 0.05}s`;
    });
  }
  $$('.nav-item').forEach((n) => {
    n.classList.toggle('nav-item--active', n.dataset.screen === screen);
  });
  if (screen === 'home') renderDashboard();
  if (screen === 'transactions') renderTransactions();
  if (screen === 'goals') renderGoals();
  if (screen === 'analysis') renderAnalysis();
  if (screen === 'settings') renderSettings();
}

// ——— Splash ———
function initSplash() {
  const splash = $('#splash');
  const shown = sessionStorage.getItem('fina_splash_shown');
  if (shown) {
    splash?.remove();
    return;
  }
  sessionStorage.setItem('fina_splash_shown', '1');
  setTimeout(() => {
    splash?.classList.add('splash--hide');
    setTimeout(() => splash?.remove(), 500);
  }, 1200);
}

// ——— Dashboard ———
function renderDashboard() {
  const now = new Date();
  const stats = getMonthStats(now.getFullYear(), now.getMonth());
  renderGreeting();

  const balanceEl = $('#hero-balance');
  balanceEl.classList.toggle('amount--negative', stats.balance < 0);
  animateCount(balanceEl, stats.balance);

  const total = stats.income + stats.expense || 1;
  const incPct = (stats.income / total) * 100;
  const expPct = (stats.expense / total) * 100;
  $('#bar-income').style.width = `${incPct}%`;
  $('#bar-expense').style.width = `${expPct}%`;
  $('#legend-income').textContent = `Ingresos ${incPct.toFixed(0)}%`;
  $('#legend-expense').textContent = `Egresos ${expPct.toFixed(0)}%`;
  const alertEl = $('#hero-alert');
  alertEl?.classList.toggle('hidden', stats.balance >= 0);
  if (alertEl && !alertEl.classList.contains('hidden')) {
    mountIcon($('#hero-alert-icon'), 'alert', { size: 18, color: '#FCD34D' });
  }

  $('#metric-income').textContent = formatMoney(stats.income);
  $('#metric-expense').textContent = formatMoney(stats.expense);
  $('#metric-savings').textContent = formatMoney(stats.savings);

  const saveRate = stats.income > 0 ? (stats.savings / stats.income) * 100 : 0;
  const rateEl = $('#savings-rate');
  rateEl.textContent = `${saveRate.toFixed(1)}%`;
  const rateCard = $('#savings-rate-card');
  rateCard.className = 'card fade-in';
  let msg = 'Intenta ahorrar más';
  if (saveRate >= 20) { rateCard.classList.add('rate--good'); msg = '¡Excelente disciplina!'; }
  else if (saveRate >= 10) { rateCard.classList.add('rate--mid'); msg = 'Vas bien, puedes mejorar'; }
  else { rateCard.classList.add('rate--low'); }
  $('#savings-rate-msg').textContent = msg;
  const per100 = stats.income > 0 ? (saveRate).toFixed(0) : '0';
  $('#savings-rate-desc').textContent = `De cada ${formatMoney(100, true)} que ganas, ahorras ${formatMoney(Number(per100), true)}`;

  const day = now.getDate();
  const dim = daysInMonth(now.getFullYear(), now.getMonth());
  const projected = day > 0 ? (stats.expense / day) * dim : 0;
  $('#projection-text').textContent = `A este ritmo gastarás ${formatMoney(projected)} este mes`;
  $('#projection-warn')?.classList.toggle('hidden', projected <= stats.income);

  const monthLabel = now.toLocaleDateString('es-PA', { month: 'long', year: 'numeric' });
  $('#hero-month').textContent = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);

  const top = getTopExpenseCategory(stats.transactions);
  const topCard = $('#top-expense-card');
  if (top) {
    const meta = getCategoryMeta(top.category, 'expense');
    mountIcon($('#top-expense-icon'), meta.id, { size: 32, color: meta.color });
    $('#top-expense-name').textContent = meta.name;
    $('#top-expense-amount').textContent = formatMoney(top.amount);
    $('#top-expense-pct').textContent = `${top.percent.toFixed(0)}% del total`;
    topCard.classList.remove('hidden');
  } else topCard?.classList.add('hidden');

  renderRecentTransactions();
  loadBarChart();
}

function renderRecentTransactions() {
  const list = getTransactions().slice(0, 5);
  const container = $('#recent-list');
  container.innerHTML = '';
  if (!list.length) {
    container.innerHTML = '<p class="muted text-center">Sin transacciones recientes</p>';
    return;
  }
  list.forEach((tx) => container.appendChild(createTxRow(tx, true)));
}

function loadBarChart() {
  const wrap = $('#chart-bar-wrap');
  const skeleton = $('#chart-bar-skeleton');
  skeleton?.classList.remove('hidden');
  wrap?.classList.add('hidden');
  setTimeout(() => {
    skeleton?.classList.add('hidden');
    wrap?.classList.remove('hidden');
    const data = getLast6MonthsStats();
    renderBarChart($('#chart-bar'), data, formatMoney);
  }, 400);
}

// ——— Transacciones ———
function renderTransactions() {
  let txs = filterByMonth(getTransactions(), state.txYear, state.txMonth);
  if (state.txFilter === 'income') txs = txs.filter((t) => t.type === 'income');
  if (state.txFilter === 'expense') txs = txs.filter((t) => t.type === 'expense');
  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    txs = txs.filter((t) =>
      t.description?.toLowerCase().includes(q) ||
      getCategoryMeta(t.category, t.type).name.toLowerCase().includes(q)
    );
  }

  const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  $('#tx-summary-income').textContent = formatMoney(income);
  $('#tx-summary-expense').textContent = formatMoney(expense);
  $('#tx-summary-balance').textContent = formatMoney(income - expense);

  const monthDate = new Date(state.txYear, state.txMonth, 1);
  $('#tx-month-label').textContent = monthDate.toLocaleDateString('es-PA', { month: 'long', year: 'numeric' });

  const list = $('#tx-list');
  const empty = $('#tx-empty');
  list.innerHTML = '';

  if (!txs.length) {
    empty?.classList.remove('hidden');
    return;
  }
  empty?.classList.add('hidden');

  const groups = {};
  txs.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach((tx) => {
    const key = formatDateGroup(tx.date);
    if (!groups[key]) groups[key] = [];
    groups[key].push(tx);
  });

  Object.entries(groups).forEach(([label, items]) => {
    const section = document.createElement('div');
    section.className = 'tx-group fade-in';
    section.innerHTML = `<h3 class="tx-group-title">${label}</h3>`;
    const ul = document.createElement('div');
    ul.className = 'tx-group-list';
    items.forEach((tx) => ul.appendChild(createTxRow(tx, false)));
    section.appendChild(ul);
    list.appendChild(section);
  });
}

function createTxRow(tx, swipeDeleteOnly) {
  const meta = getCategoryMeta(tx.category, tx.type);
  const row = document.createElement('div');
  row.className = 'tx-row';
  row.dataset.id = tx.id;
  const sign = tx.type === 'income' ? '+' : '-';
  const colorClass = tx.type === 'income' ? 'amount--income' : 'amount--expense';
  row.innerHTML = `
    <div class="tx-row-actions">
      <button type="button" class="tx-action tx-action--edit" aria-label="Editar">${iconSvg('edit', { size: 20, color: '#fff' })}</button>
      <button type="button" class="tx-action tx-action--delete" aria-label="Eliminar">${iconSvg('trash', { size: 20, color: '#fff' })}</button>
    </div>
    <div class="tx-row-content">
      <div class="tx-icon" style="background:${meta.color}22;color:${meta.color}">${iconSvg(meta.id, { size: 22, color: meta.color })}</div>
      <div class="tx-info">
        <span class="tx-desc">${tx.description || meta.name}</span>
        <span class="chip">${meta.name}</span>
      </div>
      <div class="tx-amount-col">
        <span class="tx-amount ${colorClass}">${sign}${formatMoney(tx.amount)}</span>
        <span class="tx-time muted">${formatTime(tx.date)}</span>
      </div>
    </div>
  `;

  initSwipeRow(row, swipeDeleteOnly);
  row.querySelector('.tx-row-content')?.addEventListener('click', () => openTxSheet(tx));
  row.querySelector('.tx-action--delete')?.addEventListener('click', () => confirmDeleteTx(tx.id));
  row.querySelector('.tx-action--edit')?.addEventListener('click', () => openTxSheet(tx));
  return row;
}

function initSwipeRow(row, deleteOnly) {
  let startX = 0;
  let currentX = 0;
  const content = row.querySelector('.tx-row-content');
  row.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
  row.addEventListener('touchmove', (e) => {
    currentX = e.touches[0].clientX - startX;
    if (currentX < 0) content.style.transform = `translateX(${Math.max(currentX, -120)}px)`;
    else if (!deleteOnly) content.style.transform = `translateX(${Math.min(currentX, 80)}px)`;
  }, { passive: true });
  row.addEventListener('touchend', () => {
    if (currentX < -60) row.classList.add('tx-row--swiped');
    else if (currentX > 60 && !deleteOnly) row.classList.add('tx-row--swiped-right');
    else row.classList.remove('tx-row--swiped', 'tx-row--swiped-right');
    content.style.transform = '';
    currentX = 0;
  });
}

function confirmDeleteTx(id) {
  if (confirm('¿Eliminar esta transacción?')) {
    deleteTransaction(id);
    showToast('Transacción eliminada', 'success');
    refreshCurrentScreen();
  }
}

// ——— Objetivos ———
function renderGoals() {
  const goals = getGoals();
  const summary = getGoalsSummary(goals);
  $('#goals-active-count').textContent = summary.activeCount;
  $('#goals-saved').textContent = formatMoney(summary.saved);
  $('#goals-targets').textContent = formatMoney(summary.targets);
  $('#goals-global-bar').style.width = `${Math.min(100, summary.percent)}%`;

  const list = $('#goals-list');
  list.innerHTML = '';
  if (!goals.length) {
    list.innerHTML = '<p class="muted text-center pad">Crea tu primer objetivo con +</p>';
    return;
  }

  goals.forEach((g) => {
    const pct = g.targetAmount > 0 ? (g.currentAmount / g.targetAmount) * 100 : 0;
    const status = getGoalStatus(g);
    const gradClass = getProgressGradientClass(pct);
    const card = document.createElement('article');
    card.className = `card goal-card fade-in ${pct >= 100 ? 'goal-card--complete' : ''}`;
    card.innerHTML = `
      <div class="goal-header">
        <span class="goal-icon-wrap">${iconHtml(getGoalIcon(g), { size: 36, color: 'var(--accent-end)' })}</span>
        <div>
          <h3>${g.name}</h3>
          <span class="chip chip--status chip--${status.key}">${iconHtml(statusIconId(status.key), { size: 14 })} ${status.label}</span>
        </div>
        <button type="button" class="btn-icon goal-menu-btn" data-id="${g.id}">···</button>
      </div>
      <p class="goal-amounts">${formatMoney(g.currentAmount)} de ${formatMoney(g.targetAmount)}</p>
      <p class="goal-pct">${pct.toFixed(0)}%</p>
      <div class="progress-bar ${gradClass}">
        <div class="progress-bar__fill" style="width:${Math.min(100, pct)}%"></div>
      </div>
      <p class="muted goal-deadline">${getDeadlineLabel(g.deadline)}</p>
      <p class="goal-projection">${getProjectionMessage(g, formatMoney)}</p>
      <button type="button" class="btn btn--secondary btn-contribute" data-id="${g.id}">${iconHtml('contribute', { size: 18 })} Agregar dinero</button>
    `;
    list.appendChild(card);

    card.querySelector('.btn-contribute')?.addEventListener('click', () => openContributeModal(g.id));
    card.querySelector('.goal-menu-btn')?.addEventListener('click', () => openGoalMenu(g));
  });
}

function openGoalMenu(goal) {
  const action = prompt('Opciones:\n1 = Editar\n2 = Eliminar\n\nEscribe el número:');
  if (action === '1') openGoalSheet(goal);
  if (action === '2' && confirm('¿Eliminar objetivo?')) {
    deleteGoal(goal.id);
    showToast('Objetivo eliminado', 'success');
    renderGoals();
  }
}

function openContributeModal(goalId) {
  const amount = prompt('Monto a agregar:');
  if (!amount || isNaN(amount)) return;
  const note = prompt('Nota (opcional):') || '';
  addContribution(goalId, parseFloat(amount), note);
  showToast('Contribución agregada', 'success');
  renderGoals();
}

// ——— Análisis ———
function renderAnalysis() {
  const stats = getMonthStats(state.analysisYear, state.analysisMonth);
  const prevM = state.analysisMonth === 0 ? 11 : state.analysisMonth - 1;
  const prevY = state.analysisMonth === 0 ? state.analysisYear - 1 : state.analysisYear;
  const prevStats = getMonthStats(prevY, prevM);

  const monthDate = new Date(state.analysisYear, state.analysisMonth, 1);
  $('#analysis-month-label').textContent = monthDate.toLocaleDateString('es-PA', { month: 'long', year: 'numeric' });

  const expenses = stats.transactions.filter((t) => t.type === 'expense');
  const catMap = {};
  expenses.forEach((t) => {
    catMap[t.category] = (catMap[t.category] || 0) + t.amount;
  });
  const categoryData = Object.entries(catMap).map(([id, amount]) => {
    const meta = getCategoryMeta(id, 'expense');
    return { id, name: meta.name, amount };
  }).sort((a, b) => b.amount - a.amount);

  const skeleton = $('#chart-donut-skeleton');
  const wrap = $('#chart-donut-wrap');
  skeleton?.classList.remove('hidden');
  wrap?.classList.add('hidden');
  setTimeout(() => {
    skeleton?.classList.add('hidden');
    wrap?.classList.remove('hidden');
    const { total } = renderDonutChart($('#chart-donut'), categoryData, formatMoney) || { total: 0 };
    $('#donut-center').textContent = formatMoney(total || stats.expense);
    renderDonutLegend(categoryData, total || stats.expense);
  }, 400);

  // Insights
  const byDay = {};
  expenses.forEach((t) => {
    const key = t.date.slice(0, 10);
    byDay[key] = (byDay[key] || 0) + t.amount;
  });
  let maxDay = null;
  let maxAmt = 0;
  Object.entries(byDay).forEach(([d, a]) => { if (a > maxAmt) { maxAmt = a; maxDay = d; } });
  $('#insight-expensive').textContent = maxDay
    ? `${new Date(maxDay).toLocaleDateString('es-PA', { day: 'numeric', month: 'short' })} · ${formatMoney(maxAmt)}`
    : '—';
  const dim = daysInMonth(state.analysisYear, state.analysisMonth);
  const dayNow = state.analysisMonth === new Date().getMonth() && state.analysisYear === new Date().getFullYear()
    ? new Date().getDate() : dim;
  $('#insight-avg').textContent = formatMoney(dayNow > 0 ? stats.expense / dayNow : 0);
  const daysWithSpend = Object.keys(byDay).length;
  $('#insight-no-spend').textContent = String(Math.max(0, dayNow - daysWithSpend));

  const freq = {};
  expenses.forEach((t) => { freq[t.category] = (freq[t.category] || 0) + 1; });
  let topFreq = '—';
  let topCount = 0;
  Object.entries(freq).forEach(([c, n]) => { if (n > topCount) { topCount = n; topFreq = getCategoryMeta(c, 'expense').name; } });
  $('#insight-freq').textContent = `${topFreq} (${topCount})`;

  renderAnalysisTable(categoryData, prevStats);
  renderBudgets(stats);
}

function renderDonutLegend(data, total) {
  const el = $('#donut-legend');
  el.innerHTML = data.map((d, i) => {
    const pct = total ? ((d.amount / total) * 100).toFixed(1) : 0;
    return `<div class="legend-item"><span class="legend-dot" style="background:var(--chart-${i % 12})"></span>${iconHtml(d.id, { size: 16 })}<span>${d.name}</span><span class="muted">${formatMoney(d.amount)} · ${pct}%</span></div>`;
  }).join('');
}

function renderAnalysisTable(currentCats, prevStats) {
  const prevMap = {};
  prevStats.transactions.filter((t) => t.type === 'expense').forEach((t) => {
    prevMap[t.category] = (prevMap[t.category] || 0) + t.amount;
  });
  const tbody = $('#analysis-table-body');
  const rows = EXPENSE_CATEGORIES.map((cat) => {
    const cur = currentCats.find((c) => c.id === cat.id)?.amount || 0;
    const prev = prevMap[cat.id] || 0;
    const diff = prev > 0 ? ((cur - prev) / prev) * 100 : (cur > 0 ? 100 : 0);
    return { ...cat, cur, prev, diff };
  }).filter((r) => r.cur > 0 || r.prev > 0);

  const { col, dir } = state.sortAnalysis;
  rows.sort((a, b) => {
    const map = { category: 'name', cur: 'cur', prev: 'prev', diff: 'diff' };
    const k = map[col] || 'name';
    return (a[k] > b[k] ? 1 : -1) * dir;
  });

  let totalCur = 0;
  let totalPrev = 0;
  tbody.innerHTML = rows.map((r) => {
    totalCur += r.cur;
    totalPrev += r.prev;
    const arrow = r.diff > 0 ? '↑' : '↓';
    const cls = r.diff > 0 ? 'diff--up' : 'diff--down';
    return `<tr>
      <td class="td-icon">${iconHtml(r.id, { size: 18 })} ${r.name}</td>
      <td>${formatMoney(r.cur)}</td>
      <td>${formatMoney(r.prev)}</td>
      <td class="${cls}">${arrow} ${Math.abs(r.diff).toFixed(0)}%</td>
    </tr>`;
  }).join('');
  const totalDiff = totalPrev > 0 ? ((totalCur - totalPrev) / totalPrev) * 100 : 0;
  $('#analysis-table-total').innerHTML = `<tr class="total-row">
    <td><strong>Total</strong></td>
    <td><strong>${formatMoney(totalCur)}</strong></td>
    <td><strong>${formatMoney(totalPrev)}</strong></td>
    <td>${totalDiff > 0 ? '↑' : '↓'} ${Math.abs(totalDiff).toFixed(0)}%</td>
  </tr>`;
}

function renderBudgets(stats) {
  const budgets = getBudgets();
  const container = $('#budgets-list');
  container.innerHTML = '';
  const entries = Object.entries(budgets).filter(([, v]) => v?.enabled && v?.limit > 0);
  if (!entries.length) {
    container.innerHTML = '<p class="muted">Configura presupuestos en Ajustes</p>';
    return;
  }
  entries.forEach(([catId, cfg]) => {
    const spent = stats.transactions.filter((t) => t.type === 'expense' && t.category === catId)
      .reduce((s, t) => s + t.amount, 0);
    const pct = cfg.limit > 0 ? (spent / cfg.limit) * 100 : 0;
    const meta = cfg.name ? { id: cfg.icon || 'target', name: cfg.name } : getCategoryMeta(catId, 'expense');
    let barClass = 'budget--ok';
    if (pct >= 90) barClass = 'budget--danger';
    else if (pct >= 70) barClass = 'budget--warn';
    const div = document.createElement('div');
    div.className = `budget-item ${barClass} fade-in`;
    div.innerHTML = `
      <div class="budget-header"><span class="budget-label">${iconHtml(meta.id, { size: 18 })} ${meta.name}</span><span>${pct.toFixed(0)}%</span></div>
      <div class="progress-bar"><div class="progress-bar__fill" style="width:${Math.min(100, pct)}%"></div></div>
      <p class="muted">${formatMoney(spent)} de ${formatMoney(cfg.limit)} · ${pct.toFixed(0)}% usado</p>
    `;
    container.appendChild(div);
  });
}

// ——— Configuración ———
function renderSettings() {
  const s = getSettings();
  $('#settings-name').value = s.name || '';
  const initials = (s.name || 'F').slice(0, 2).toUpperCase();
  $('#settings-avatar').textContent = initials;

  const currencyList = $('#currency-list');
  currencyList.innerHTML = CURRENCIES.map((c) => `
    <label class="currency-option ${c.code === s.currency ? 'currency-option--active' : ''}">
      <input type="radio" name="currency" value="${c.code}" ${c.code === s.currency ? 'checked' : ''} hidden>
      <span>${c.code}</span> <span class="muted">${c.symbol}</span>
    </label>
  `).join('');

  currencyList.querySelectorAll('input').forEach((inp) => {
    inp.addEventListener('change', () => {
      const cur = CURRENCIES.find((c) => c.code === inp.value);
      saveSettings({ currency: cur.code, currencySymbol: cur.symbol });
      $$('.currency-option', currencyList).forEach((l) => l.classList.toggle('currency-option--active', l.querySelector('input')?.value === cur.code));
      showToast('Moneda actualizada', 'success');
      refreshCurrentScreen();
    });
  });

  renderBudgetSettings();
}

function renderBudgetSettings() {
  const budgets = getBudgets();
  const list = $('#budget-settings-list');
  list.innerHTML = EXPENSE_CATEGORIES.map((cat) => {
    const cfg = budgets[cat.id] || { limit: 0, enabled: false };
    return `
      <div class="budget-setting-row">
        <span class="budget-label">${iconHtml(cat.id, { size: 18 })} ${cat.name}</span>
        <label class="toggle">
          <input type="checkbox" data-cat="${cat.id}" class="budget-toggle" ${cfg.enabled ? 'checked' : ''}>
          <span class="toggle-slider"></span>
        </label>
        <input type="number" class="budget-limit-input" data-cat="${cat.id}" value="${cfg.limit || ''}" placeholder="0" ${cfg.enabled ? '' : 'disabled'}>
      </div>
    `;
  }).join('');
}

// ——— Sheet transacción ———
let sheetState = { type: 'expense', category: 'alimentacion', amount: '' };

function openTxSheet(tx = null) {
  state.editingTx = tx;
  const sheet = $('#sheet-tx');
  sheet.classList.add('sheet--open');
  $('#sheet-backdrop').classList.add('backdrop--visible');

  const s = getSettings();
  const symEl = $('#amount-symbol');
  if (symEl) symEl.textContent = s.currency === 'PAB' ? 'B/.' : s.currencySymbol;

  sheetState.type = tx?.type || 'expense';
  sheetState.category = tx?.category || (sheetState.type === 'income' ? 'salario' : 'alimentacion');
  sheetState.amount = tx ? String(tx.amount) : '';

  $('#tx-description').value = tx?.description || '';
  $('#tx-date').value = tx ? tx.date.slice(0, 10) : new Date().toISOString().slice(0, 10);
  $('#tx-amount').value = tx ? formatAmountInput(tx.amount) : '';
  updateTxTypeUI();
  renderCategoryGrid();
  $('#sheet-tx-title').textContent = tx ? 'Editar transacción' : 'Nueva transacción';
}

function closeTxSheet() {
  $('#sheet-tx').classList.remove('sheet--open');
  $('#sheet-backdrop').classList.remove('backdrop--visible');
  state.editingTx = null;
}

function updateTxTypeUI() {
  $$('.type-toggle-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.type === sheetState.type);
  });
  const btn = $('#btn-save-tx');
  btn.textContent = sheetState.type === 'income' ? 'Guardar ingreso' : 'Guardar egreso';
  btn.className = `btn btn--primary ${sheetState.type === 'income' ? 'btn--income' : 'btn--expense'}`;
}

function renderCategoryGrid() {
  const cats = sheetState.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const grid = $('#category-grid');
  grid.innerHTML = cats.map((c) => `
    <button type="button" class="cat-pill ${c.id === sheetState.category ? 'cat-pill--active' : ''}"
      data-id="${c.id}" style="--cat-color:${c.color}">
      ${iconHtml(c.id, { size: 20, color: c.color })}<span>${c.name}</span>
    </button>
  `).join('');
  grid.querySelectorAll('.cat-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      sheetState.category = pill.dataset.id;
      renderCategoryGrid();
    });
  });
}

function formatAmountInput(val) {
  const parts = String(val).replace(/[^\d.]/g, '').split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.length > 1 ? `${parts[0]}.${parts[1].slice(0, 2)}` : parts[0];
}

function parseAmount(str) {
  return parseFloat(String(str).replace(/,/g, '')) || 0;
}

async function saveTx() {
  const btn = $('#btn-save-tx');
  btn.classList.add('loading');
  const amount = parseAmount($('#tx-amount').value);
  if (amount <= 0) {
    showToast('Ingresa un monto válido', 'error');
    btn.classList.remove('loading');
    return;
  }
  const desc = $('#tx-description').value.slice(0, 60);
  const date = new Date($('#tx-date').value + 'T12:00:00').toISOString();

  if (sheetState.type === 'expense') {
    const now = new Date();
    const stats = getMonthStats(now.getFullYear(), now.getMonth());
    if (stats.income === 0) showToast('No olvidés registrar tus ingresos del mes', 'info');
    const catTotal = stats.transactions.filter((t) => t.type === 'expense' && t.category === sheetState.category)
      .reduce((s, t) => s + t.amount, 0) + amount;
    if (stats.income > 0) {
      const pct = (catTotal / stats.income) * 100;
      if (pct > 30) {
        const meta = getCategoryMeta(sheetState.category, 'expense');
        showToast(`Llevas el ${pct.toFixed(0)}% de tus ingresos en ${meta.name}`, 'warning');
      }
    }
  }

  const data = { type: sheetState.type, amount, category: sheetState.category, description: desc, date };
  if (state.editingTx) updateTransaction(state.editingTx.id, data);
  else addTransaction(data);

  btn.classList.remove('loading');
  showToast(state.editingTx ? 'Transacción actualizada' : 'Transacción guardada', 'success');
  closeTxSheet();
  refreshCurrentScreen();
}

// ——— Sheet objetivo ———
function openGoalSheet(goal = null) {
  state.editingGoal = goal;
  $('#sheet-goal').classList.add('sheet--open');
  $('#sheet-backdrop').classList.add('backdrop--visible');
  $('#goal-name').value = goal?.name || '';
  $('#goal-target').value = goal?.targetAmount || '';
  $('#goal-current').value = goal?.currentAmount || '';
  $('#goal-deadline').value = goal ? goal.deadline.slice(0, 10) : '';
  $('#goal-description').value = goal?.description || '';
  renderIconGrid(getGoalIcon(goal || {}));
}

function closeGoalSheet() {
  $('#sheet-goal').classList.remove('sheet--open');
  if (!$('#sheet-tx').classList.contains('sheet--open')) {
    $('#sheet-backdrop').classList.remove('backdrop--visible');
  }
  state.editingGoal = null;
}

function renderIconGrid(selected) {
  const grid = $('#icon-grid');
  if (!grid) return;
  grid.innerHTML = GOAL_ICON_IDS.map((id) =>
    `<button type="button" class="icon-pick-btn ${id === selected ? 'icon-pick-btn--active' : ''}" data-icon="${id}" aria-label="${id}">${iconSvg(id, { size: 22 })}</button>`
  ).join('');
  grid._selected = selected;
  grid.querySelectorAll('.icon-pick-btn').forEach((b) => {
    b.addEventListener('click', () => {
      grid._selected = b.dataset.icon;
      renderIconGrid(grid._selected);
    });
  });
}

function saveGoal() {
  const name = $('#goal-name').value.trim();
  const targetAmount = parseFloat($('#goal-target').value) || 0;
  const currentAmount = parseFloat($('#goal-current').value) || 0;
  const deadline = new Date($('#goal-deadline').value + 'T12:00:00').toISOString();
  const description = $('#goal-description').value.trim();
  const icon = $('#icon-grid')?._selected || 'target';
  if (!name || targetAmount <= 0) {
    showToast('Completa nombre y meta', 'error');
    return;
  }
  const data = { name, icon, targetAmount, currentAmount, deadline, description };
  if (state.editingGoal) updateGoal(state.editingGoal.id, data);
  else addGoal({ ...data, contributions: currentAmount > 0 ? [{ amount: currentAmount, date: new Date().toISOString(), note: 'Inicial' }] : [] });
  closeGoalSheet();
  showToast('Objetivo guardado', 'success');
  renderGoals();
}

// ——— Service Worker ———
function registerSW() {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

function refreshCurrentScreen() {
  navigate(state.screen);
}

// ——— Init ———
function bindEvents() {
  $$('.nav-item[data-screen]').forEach((n) => {
    n.addEventListener('click', () => navigate(n.dataset.screen));
  });
  $('#nav-add')?.addEventListener('click', () => openTxSheet());
  $('#btn-settings')?.addEventListener('click', () => navigate('settings'));
  $('#btn-back-settings')?.addEventListener('click', () => navigate('home'));
  $('#link-all-tx')?.addEventListener('click', () => navigate('transactions'));

  $$('.filter-pill').forEach((p) => {
    p.addEventListener('click', () => {
      $$('.filter-pill').forEach((x) => x.classList.remove('active'));
      p.classList.add('active');
      state.txFilter = p.dataset.filter;
      renderTransactions();
    });
  });

  $('#tx-prev-month')?.addEventListener('click', () => {
    if (state.txMonth === 0) { state.txMonth = 11; state.txYear--; }
    else state.txMonth--;
    renderTransactions();
  });
  $('#tx-next-month')?.addEventListener('click', () => {
    if (state.txMonth === 11) { state.txMonth = 0; state.txYear++; }
    else state.txMonth++;
    renderTransactions();
  });

  $('#analysis-prev-month')?.addEventListener('click', () => {
    if (state.analysisMonth === 0) { state.analysisMonth = 11; state.analysisYear--; }
    else state.analysisMonth--;
    renderAnalysis();
  });
  $('#analysis-next-month')?.addEventListener('click', () => {
    if (state.analysisMonth === 11) { state.analysisMonth = 0; state.analysisYear++; }
    else state.analysisMonth++;
    renderAnalysis();
  });

  $('#btn-search')?.addEventListener('click', () => {
    state.searchOpen = !state.searchOpen;
    $('#search-bar')?.classList.toggle('hidden', !state.searchOpen);
    if (state.searchOpen) $('#search-input')?.focus();
  });
  $('#search-input')?.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderTransactions();
  });

  $('#btn-add-first')?.addEventListener('click', () => openTxSheet());
  $('#btn-new-goal')?.addEventListener('click', () => openGoalSheet());

  $$('.type-toggle-btn').forEach((b) => {
    b.addEventListener('click', () => {
      sheetState.type = b.dataset.type;
      sheetState.category = sheetState.type === 'income' ? 'salario' : 'alimentacion';
      updateTxTypeUI();
      renderCategoryGrid();
    });
  });

  $('#tx-amount')?.addEventListener('input', (e) => {
    e.target.value = formatAmountInput(e.target.value.replace(/[^\d.,]/g, ''));
  });
  $('#tx-description')?.addEventListener('input', (e) => {
    $('#desc-counter').textContent = `${e.target.value.length}/60`;
  });

  $('#btn-save-tx')?.addEventListener('click', saveTx);
  $('#btn-save-goal')?.addEventListener('click', saveGoal);

  $('#sheet-backdrop')?.addEventListener('click', () => {
    closeTxSheet();
    closeGoalSheet();
  });

  initSheetDrag($('#sheet-tx'), closeTxSheet);
  initSheetDrag($('#sheet-goal'), closeGoalSheet);

  $('#settings-save-name')?.addEventListener('click', () => {
    saveSettings({ name: $('#settings-name').value.trim() });
    showToast('Nombre guardado', 'success');
    renderSettings();
  });

  $('#btn-save-budgets')?.addEventListener('click', () => {
    const budgets = {};
    $$('.budget-setting-row').forEach((row) => {
      const cat = row.querySelector('.budget-toggle')?.dataset.cat;
      budgets[cat] = {
        enabled: row.querySelector('.budget-toggle')?.checked,
        limit: parseFloat(row.querySelector('.budget-limit-input')?.value) || 0,
      };
    });
    saveBudgets(budgets);
    showToast('Presupuestos guardados', 'success');
  });

  document.addEventListener('change', (e) => {
    if (e.target.classList.contains('budget-toggle')) {
      const row = e.target.closest('.budget-setting-row');
      row.querySelector('.budget-limit-input').disabled = !e.target.checked;
    }
  });

  $('#btn-export')?.addEventListener('click', () => {
    const data = exportAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fina_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    showToast('Respaldo descargado', 'success');
  });

  $('#import-file')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importAllData(JSON.parse(reader.result));
        showToast('Datos importados', 'success');
        refreshCurrentScreen();
      } catch {
        showToast('Archivo inválido', 'error');
      }
    };
    reader.readAsText(file);
  });

  $('#btn-delete-all')?.addEventListener('click', () => {
    $('#modal-delete').classList.add('modal--open');
  });
  $('#btn-cancel-delete')?.addEventListener('click', () => {
    $('#modal-delete').classList.remove('modal--open');
    $('#delete-confirm-input').value = '';
  });
  $('#btn-confirm-delete')?.addEventListener('click', () => {
    if ($('#delete-confirm-input').value === 'BORRAR') {
      clearAllData();
      saveSettings({ ...getSettings(), onboarded: false });
      $('#modal-delete').classList.remove('modal--open');
      location.reload();
    } else showToast('Escribe BORRAR para confirmar', 'error');
  });

  $$('.goal-type-btn').forEach((b) => {
    b.addEventListener('click', () => {
      const iconId = b.dataset.icon || 'target';
      $('#goal-name').value = b.dataset.label || '';
      renderIconGrid(iconId);
    });
  });

  $$('.analysis-th').forEach((th) => {
    th.addEventListener('click', () => {
      const col = th.dataset.col;
      if (state.sortAnalysis.col === col) state.sortAnalysis.dir *= -1;
      else { state.sortAnalysis.col = col; state.sortAnalysis.dir = 1; }
      renderAnalysis();
    });
  });
}

function initSheetDrag(sheet, onClose) {
  if (!sheet) return;
  let startY = 0;
  const handle = sheet.querySelector('.sheet-handle');
  const onStart = (y) => { startY = y; sheet._dragging = true; };
  const onMove = (y) => {
    if (!sheet._dragging) return;
    const dy = Math.max(0, y - startY);
    sheet.style.transform = `translateY(${dy}px)`;
  };
  const onEnd = (y) => {
    if (!sheet._dragging) return;
    sheet._dragging = false;
    if (y - startY > 100) onClose();
    sheet.style.transform = '';
  };
  handle?.addEventListener('touchstart', (e) => onStart(e.touches[0].clientY), { passive: true });
  handle?.addEventListener('touchmove', (e) => onMove(e.touches[0].clientY), { passive: true });
  handle?.addEventListener('touchend', (e) => onEnd(e.changedTouches[0].clientY));
}

/** Monta iconos estáticos del HTML (métricas, insights, tipos de meta) */
function initStaticIcons() {
  $$('.metric-icon').forEach((el) => {
    const id = el.dataset.icon;
    const colors = { income: '#4ADE80', expense: '#F87171', savings: '#A78BFA' };
    mountIcon(el, id, { size: 28, color: colors[id] || 'currentColor' });
  });
  $$('.insight-icon').forEach((el) => mountIcon(el, el.dataset.icon, { size: 26, color: '#8884A0' }));
  mountIcon($('#hero-alert-icon'), 'alert', { size: 18, color: '#FCD34D' });
  $$('.goal-type-btn').forEach((btn) => {
    const iconId = btn.dataset.icon;
    const label = btn.dataset.label || '';
    btn.innerHTML = `${iconSvg(iconId, { size: 20 })}<span>${label}</span>`;
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initSplash();
  initStaticIcons();
  bindEvents();
  initOnboarding({
    formatMoney,
    onComplete: () => {
      showToast('¡Bienvenido a Fina!', 'success');
      navigate('home');
    },
  });
  registerSW();
  if (getSettings().onboarded) navigate('home');
});
