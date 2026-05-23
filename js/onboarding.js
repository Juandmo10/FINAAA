/**
 * onboarding.js — Configuración inicial guiada (sin datos de ejemplo)
 */

import {
  saveSettings, clearAllData, addTransaction, saveBudgets, addGoal,
  CURRENCIES, INCOME_CATEGORIES, EXPENSE_CATEGORIES, uuid,
} from './storage.js';
import { iconSvg, iconHtml } from './icons.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Cubetas por defecto para asignar el saldo restante */
const DEFAULT_BUCKETS = [
  { id: 'comida', name: 'Comida', icon: 'alimentacion', budgetCategory: 'alimentacion' },
  { id: 'actividades', name: 'Actividades', icon: 'entretenimiento', budgetCategory: 'entretenimiento' },
  { id: 'ahorro', name: 'Ahorro', icon: 'savings', isSavings: true },
];

export function initOnboarding({ onComplete, formatMoney }) {
  const settings = JSON.parse(localStorage.getItem('fina_settings') || '{}');
  if (settings.onboarded) {
    $('#onboarding')?.classList.add('hidden');
    return;
  }

  const ob = $('#onboarding');
  ob?.classList.remove('hidden');

  const draft = {
    incomes: [],
    expenses: [],
    buckets: DEFAULT_BUCKETS.map((b) => ({ ...b, amount: 0 })),
    customBuckets: [],
    goalReserves: [],
  };

  let step = 0;
  const slides = $$('.onboarding-slide', ob);
  const dotsContainer = $('.onboarding-dots', ob);
  const nextBtn = $('#onboarding-next');

  function buildDots() {
    dotsContainer.innerHTML = slides.map((_, i) =>
      `<span class="onboarding-dot${i === step ? ' onboarding-dot--active' : ''}" data-i="${i}"></span>`
    ).join('');
  }

  function goTo(i) {
    step = Math.max(0, Math.min(i, slides.length - 1));
    slides.forEach((s, idx) => s.classList.toggle('onboarding-slide--active', idx === step));
    buildDots();
    if (step === 2) renderIncomeStep(formatMoney);
    if (step === 3) renderExpenseStep(formatMoney);
    if (step === 4) renderAllocationStep(formatMoney);
    const isLast = step === slides.length - 1;
    if (nextBtn) {
      nextBtn.textContent = isLast ? 'Empezar' : 'Continuar';
      nextBtn.classList.toggle('hidden', isLast);
    }
    $('#onboarding-start')?.classList.toggle('hidden', !isLast);
  }

  function parseAmount(str) {
    return parseFloat(String(str).replace(/,/g, '')) || 0;
  }

  function monthDateISO() {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate(), 12).toISOString();
  }

  // ——— Ingresos ———
  function renderIncomeStep(formatMoney) {
    const list = $('#ob-income-list');
    if (!draft.incomes.length) draft.incomes.push({ amount: '', category: 'salario', description: '' });
    list.innerHTML = draft.incomes.map((row, i) => incomeRowHtml(row, i)).join('');
    bindIncomeRows(formatMoney);
    updateIncomeTotal(formatMoney);
  }

  function incomeRowHtml(row, i) {
    const opts = INCOME_CATEGORIES.map((c) =>
      `<option value="${c.id}" ${row.category === c.id ? 'selected' : ''}>${c.name}</option>`
    ).join('');
    return `
      <div class="ob-entry" data-i="${i}">
        <div class="ob-entry-icon">${iconSvg(row.category || 'salario', { size: 20 })}</div>
        <div class="ob-entry-fields">
          <input type="text" inputmode="decimal" class="ob-amount" data-field="amount" placeholder="0.00" value="${row.amount}">
          <select class="ob-select" data-field="category">${opts}</select>
          <input type="text" class="ob-desc" data-field="description" placeholder="Ej. Salario" value="${row.description || ''}" maxlength="40">
        </div>
        <button type="button" class="ob-remove" data-remove-income="${i}" aria-label="Quitar">×</button>
      </div>`;
  }

  function bindIncomeRows(formatMoney) {
    $$('#ob-income-list .ob-entry').forEach((entry) => {
      const i = Number(entry.dataset.i);
      entry.querySelectorAll('[data-field]').forEach((inp) => {
        inp.addEventListener('input', () => {
          draft.incomes[i][inp.dataset.field] = inp.value;
          if (inp.dataset.field === 'category') {
            entry.querySelector('.ob-entry-icon').innerHTML = iconSvg(inp.value, { size: 20 });
          }
          updateIncomeTotal(formatMoney);
        });
        inp.addEventListener('change', () => {
          draft.incomes[i][inp.dataset.field] = inp.value;
          updateIncomeTotal(formatMoney);
        });
      });
      entry.querySelector('[data-remove-income]')?.addEventListener('click', () => {
        if (draft.incomes.length > 1) draft.incomes.splice(i, 1);
        else draft.incomes[0] = { amount: '', category: 'salario', description: '' };
        renderIncomeStep(formatMoney);
      });
    });
  }

  function updateIncomeTotal(formatMoney) {
    const total = draft.incomes.reduce((s, r) => s + parseAmount(r.amount), 0);
    const el = $('#ob-income-total');
    if (el) el.textContent = formatMoney(total);
    return total;
  }

  // ——— Gastos ———
  function renderExpenseStep(formatMoney) {
    const list = $('#ob-expense-list');
    if (!draft.expenses.length) draft.expenses.push({ amount: '', category: 'alimentacion', description: '' });
    list.innerHTML = draft.expenses.map((row, i) => expenseRowHtml(row, i)).join('');
    bindExpenseRows(formatMoney);
    updateExpenseTotal(formatMoney);
  }

  function expenseRowHtml(row, i) {
    const opts = EXPENSE_CATEGORIES.map((c) =>
      `<option value="${c.id}" ${row.category === c.id ? 'selected' : ''}>${c.name}</option>`
    ).join('');
    return `
      <div class="ob-entry" data-i="${i}">
        <div class="ob-entry-icon">${iconSvg(row.category || 'alimentacion', { size: 20 })}</div>
        <div class="ob-entry-fields">
          <input type="text" inputmode="decimal" class="ob-amount" data-field="amount" placeholder="0.00" value="${row.amount}">
          <select class="ob-select" data-field="category">${opts}</select>
          <input type="text" class="ob-desc" data-field="description" placeholder="Ej. Supermercado" value="${row.description || ''}" maxlength="40">
        </div>
        <button type="button" class="ob-remove" data-remove-expense="${i}" aria-label="Quitar">×</button>
      </div>`;
  }

  function bindExpenseRows(formatMoney) {
    $$('#ob-expense-list .ob-entry').forEach((entry) => {
      const i = Number(entry.dataset.i);
      entry.querySelectorAll('[data-field]').forEach((inp) => {
        const sync = () => {
          draft.expenses[i][inp.dataset.field] = inp.value;
          if (inp.dataset.field === 'category') {
            entry.querySelector('.ob-entry-icon').innerHTML = iconSvg(inp.value, { size: 20 });
          }
          updateExpenseTotal(formatMoney);
          if (step === 4) renderAllocationStep(formatMoney);
        };
        inp.addEventListener('input', sync);
        inp.addEventListener('change', sync);
      });
      entry.querySelector('[data-remove-expense]')?.addEventListener('click', () => {
        if (draft.expenses.length > 1) draft.expenses.splice(i, 1);
        else draft.expenses[0] = { amount: '', category: 'alimentacion', description: '' };
        renderExpenseStep(formatMoney);
      });
    });
  }

  function updateExpenseTotal(formatMoney) {
    const total = draft.expenses.reduce((s, r) => s + parseAmount(r.amount), 0);
    const el = $('#ob-expense-total');
    if (el) el.textContent = formatMoney(total);
    return total;
  }

  // ——— Asignación del saldo ———
  function getTotals() {
    const income = draft.incomes.reduce((s, r) => s + parseAmount(r.amount), 0);
    const expense = draft.expenses.reduce((s, r) => s + parseAmount(r.amount), 0);
    return { income, expense, remaining: income - expense };
  }

  function renderAllocationStep(formatMoney) {
    const { income, expense, remaining } = getTotals();
    $('#ob-summary-income').textContent = formatMoney(income);
    $('#ob-summary-expense').textContent = formatMoney(expense);
    const remEl = $('#ob-remaining-display');
    remEl.textContent = formatMoney(remaining);
    remEl.classList.toggle('amount--negative', remaining < 0);

    const allBuckets = [...draft.buckets, ...draft.customBuckets];
    const list = $('#ob-allocation-list');
    list.innerHTML = allBuckets.map((b, i) => `
      <div class="ob-alloc-row" data-bucket="${b.id}">
        <span class="ob-alloc-icon">${iconSvg(b.icon, { size: 22 })}</span>
        <span class="ob-alloc-name">${b.name}</span>
        <input type="text" inputmode="decimal" class="ob-alloc-amount" data-alloc-i="${i}" placeholder="0.00" value="${b.amount || ''}">
      </div>
    `).join('');

    list.querySelectorAll('.ob-alloc-amount').forEach((inp) => {
      inp.addEventListener('input', () => {
        const idx = Number(inp.dataset.allocI);
        const bucket = allBuckets[idx];
        if (bucket) bucket.amount = inp.value;
        updateAllocatedSum(formatMoney, remaining);
      });
    });

    renderGoalReserves(formatMoney);
    updateAllocatedSum(formatMoney, remaining);
  }

  function getAllocatedTotal() {
    const buckets = [...draft.buckets, ...draft.customBuckets];
    const bSum = buckets.reduce((s, b) => s + parseAmount(b.amount), 0);
    const gSum = draft.goalReserves.reduce((s, g) => s + parseAmount(g.amount), 0);
    return bSum + gSum;
  }

  function updateAllocatedSum(formatMoney, remaining) {
    const allocated = getAllocatedTotal();
    const el = $('#ob-allocated-total');
    if (el) el.textContent = formatMoney(allocated);
    const warn = $('#ob-alloc-warn');
    if (warn) warn.classList.toggle('hidden', allocated <= remaining + 0.01);
  }

  function renderGoalReserves(formatMoney) {
    const wrap = $('#ob-goals-list');
    if (!draft.goalReserves.length) {
      wrap.innerHTML = '<p class="muted ob-goals-empty">Sin reservas para objetivos aún</p>';
      return;
    }
    wrap.innerHTML = draft.goalReserves.map((g, i) => `
      <div class="ob-goal-reserve" data-gi="${i}">
        <span class="ob-alloc-icon">${iconSvg(g.icon || 'target', { size: 22 })}</span>
        <input type="text" class="ob-goal-name" value="${g.name}" placeholder="Nombre del objetivo" maxlength="40">
        <input type="text" inputmode="decimal" class="ob-alloc-amount ob-goal-amount" placeholder="0.00" value="${g.amount || ''}">
        <button type="button" class="ob-remove" data-remove-goal="${i}">×</button>
      </div>
    `).join('');

    wrap.querySelectorAll('.ob-goal-reserve').forEach((row) => {
      const i = Number(row.dataset.gi);
      row.querySelector('.ob-goal-name')?.addEventListener('input', (e) => {
        draft.goalReserves[i].name = e.target.value;
      });
      row.querySelector('.ob-goal-amount')?.addEventListener('input', (e) => {
        draft.goalReserves[i].amount = e.target.value;
        updateAllocatedSum(formatMoney, getTotals().remaining);
      });
      row.querySelector('[data-remove-goal]')?.addEventListener('click', () => {
        draft.goalReserves.splice(i, 1);
        renderGoalReserves(formatMoney);
        updateAllocatedSum(formatMoney, getTotals().remaining);
      });
    });
  }

  function persistOnboarding(name, currencyCode, currencySymbol) {
    clearAllData();
    saveSettings({
      name,
      currency: currencyCode,
      currencySymbol,
      onboarded: true,
    });

    const date = monthDateISO();
    draft.incomes.forEach((row) => {
      const amount = parseAmount(row.amount);
      if (amount > 0) {
        addTransaction({
          type: 'income',
          amount,
          category: row.category || 'salario',
          description: row.description || 'Ingreso del mes',
          date,
        });
      }
    });

    draft.expenses.forEach((row) => {
      const amount = parseAmount(row.amount);
      if (amount > 0) {
        addTransaction({
          type: 'expense',
          amount,
          category: row.category || 'otros',
          description: row.description || 'Gasto del mes',
          date,
        });
      }
    });

    const budgets = {};
    [...draft.buckets, ...draft.customBuckets].forEach((b) => {
      const amt = parseAmount(b.amount);
      if (amt <= 0) return;
      const key = b.budgetCategory || b.id;
      budgets[key] = { limit: amt, enabled: true, name: b.name, icon: b.icon };
    });
    saveBudgets(budgets);

    const savingsBucket = draft.buckets.find((b) => b.isSavings);
    const savingsAmt = parseAmount(savingsBucket?.amount);

    draft.goalReserves.forEach((g) => {
      const amt = parseAmount(g.amount);
      if (!g.name?.trim() || amt <= 0) return;
      const deadline = new Date();
      deadline.setMonth(deadline.getMonth() + 12);
      addGoal({
        name: g.name.trim(),
        icon: g.icon || 'target',
        targetAmount: amt * 2,
        currentAmount: amt,
        deadline: deadline.toISOString(),
        description: 'Reservado en configuración inicial',
        contributions: [{ amount: amt, date: new Date().toISOString(), note: 'Configuración inicial' }],
      });
    });

    if (savingsAmt > 0 && !draft.goalReserves.length) {
      const deadline = new Date();
      deadline.setMonth(deadline.getMonth() + 12);
      addGoal({
        name: 'Ahorro mensual',
        icon: 'savings',
        targetAmount: savingsAmt * 12,
        currentAmount: savingsAmt,
        deadline: deadline.toISOString(),
        description: 'Meta de ahorro del mes',
        contributions: [{ amount: savingsAmt, date: new Date().toISOString(), note: 'Configuración inicial' }],
      });
    }
  }

  function finishOnboarding() {
    const name = $('#onboarding-name')?.value?.trim() || 'Usuario';
    const code = $('#onboarding-currency')?.value || 'USD';
    const cur = CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
    persistOnboarding(name, cur.code, cur.symbol);
    ob.classList.add('hidden');
    onComplete();
  }

  function validateStep() {
    if (step === 1 && !$('#onboarding-name')?.value?.trim()) {
      return 'Escribe tu nombre para continuar';
    }
    if (step === 4) {
      const { remaining } = getTotals();
      const allocated = getAllocatedTotal();
      if (allocated > remaining + 0.01) {
        return `Asignaste ${formatMoney(allocated)} pero solo quedan ${formatMoney(remaining)}`;
      }
    }
    return null;
  }

  // ——— Eventos ———
  $('#onboarding-skip')?.addEventListener('click', () => {
    if (confirm('¿Empezar sin configurar? Podrás agregar todo después.')) finishOnboarding();
  });

  nextBtn?.addEventListener('click', () => {
    const err = validateStep();
    if (err) { alert(err); return; }
    if (step === 2) syncIncomeDraft();
    if (step === 3) syncExpenseDraft();
    if (step < slides.length - 1) goTo(step + 1);
    else finishOnboarding();
  });

  $('#onboarding-start')?.addEventListener('click', () => {
    const err = validateStep();
    if (err) { alert(err); return; }
    finishOnboarding();
  });

  function syncIncomeDraft() {
    draft.incomes = $$('#ob-income-list .ob-entry').map((entry, i) => ({
      amount: entry.querySelector('[data-field="amount"]')?.value || draft.incomes[i]?.amount || '',
      category: entry.querySelector('[data-field="category"]')?.value || 'salario',
      description: entry.querySelector('[data-field="description"]')?.value || '',
    }));
  }

  function syncExpenseDraft() {
    draft.expenses = $$('#ob-expense-list .ob-entry').map((entry, i) => ({
      amount: entry.querySelector('[data-field="amount"]')?.value || draft.expenses[i]?.amount || '',
      category: entry.querySelector('[data-field="category"]')?.value || 'alimentacion',
      description: entry.querySelector('[data-field="description"]')?.value || '',
    }));
  }

  $('#ob-add-income')?.addEventListener('click', () => {
    syncIncomeDraft();
    draft.incomes.push({ amount: '', category: 'salario', description: '' });
    renderIncomeStep(formatMoney);
  });

  $('#ob-add-expense')?.addEventListener('click', () => {
    syncExpenseDraft();
    draft.expenses.push({ amount: '', category: 'alimentacion', description: '' });
    renderExpenseStep(formatMoney);
  });

  $('#ob-add-allocation')?.addEventListener('click', () => {
    const name = prompt('Nombre de la categoría (ej. Transporte, Mascotas):');
    if (!name?.trim()) return;
    draft.customBuckets.push({
      id: `custom_${uuid().slice(0, 8)}`,
      name: name.trim(),
      icon: 'target',
      budgetCategory: null,
      amount: '',
    });
    renderAllocationStep(formatMoney);
  });

  $('#ob-add-goal-alloc')?.addEventListener('click', () => {
    draft.goalReserves.push({ name: '', icon: 'target', amount: '' });
    renderAllocationStep(formatMoney);
  });

  const currencySelect = $('#onboarding-currency');
  CURRENCIES.forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.code;
    opt.textContent = `${c.code} (${c.symbol}) — ${c.name}`;
    currencySelect?.appendChild(opt);
  });
  currencySelect.value = 'USD';

  ob?.addEventListener('touchstart', (e) => { ob._touchX = e.touches[0].clientX; }, { passive: true });
  ob?.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - (ob._touchX || 0);
    if (dx < -50 && step < slides.length - 1) {
      const err = validateStep();
      if (!err) { if (step === 2) syncIncomeDraft(); if (step === 3) syncExpenseDraft(); goTo(step + 1); }
    }
    if (dx > 50 && step > 0) goTo(step - 1);
  });

  goTo(0);
}
