/**
 * goals.js — Lógica de objetivos, proyecciones y estados
 */

/**
 * Promedio mensual de contribuciones en los últimos 3 meses
 */
export function getMonthlyContributionRate(contributions = []) {
  if (!contributions.length) return 0;
  const now = new Date();
  const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
  const recent = contributions.filter((c) => new Date(c.date) >= threeMonthsAgo);
  if (!recent.length) {
    const total = contributions.reduce((s, c) => s + Number(c.amount), 0);
    const monthsSpan = Math.max(1, monthDiff(new Date(contributions[0].date), now));
    return total / monthsSpan;
  }
  const total = recent.reduce((s, c) => s + Number(c.amount), 0);
  return total / 3;
}

function monthDiff(a, b) {
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) || 1;
}

/**
 * Fecha estimada de completado al ritmo actual
 */
export function getEstimatedCompletionDate(goal) {
  const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
  if (remaining <= 0) return new Date();
  const rate = getMonthlyContributionRate(goal.contributions || []);
  if (rate <= 0) return null;
  const monthsNeeded = remaining / rate;
  const est = new Date();
  est.setMonth(est.getMonth() + Math.ceil(monthsNeeded));
  return est;
}

/**
 * Ritmo requerido mensual para llegar antes del deadline
 */
export function getRequiredMonthlyRate(goal) {
  const deadline = new Date(goal.deadline);
  const now = new Date();
  const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
  if (remaining <= 0) return 0;
  const monthsLeft = monthDiff(now, deadline);
  if (monthsLeft <= 0) return remaining;
  return remaining / monthsLeft;
}

/**
 * Estado del objetivo: on_track | at_risk | behind | completed
 */
export function getGoalStatus(goal) {
  const progress = goal.targetAmount > 0 ? goal.currentAmount / goal.targetAmount : 0;
  if (progress >= 1) return { key: 'completed', label: 'Completado' };

  const deadline = new Date(goal.deadline);
  const now = new Date();
  if (deadline < now && progress < 1) {
    return { key: 'behind', label: 'Atrasado' };
  }

  const currentRate = getMonthlyContributionRate(goal.contributions || []);
  const requiredRate = getRequiredMonthlyRate(goal);

  if (currentRate >= requiredRate * 0.9) {
    return { key: 'on_track', label: 'En camino' };
  }
  return { key: 'at_risk', label: 'En riesgo' };
}

/**
 * Texto de días restantes hasta deadline
 */
export function getDeadlineLabel(deadlineIso) {
  const deadline = new Date(deadlineIso);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  deadline.setHours(0, 0, 0, 0);
  const diffMs = deadline - now;
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (days < 0) return `Venció hace ${Math.abs(days)} días`;
  if (days === 0) return 'Vence hoy';
  if (days === 1) return 'Falta 1 día';
  if (days < 30) return `Faltan ${days} días`;
  const months = Math.round(days / 30);
  if (months === 1) return 'Vence en 1 mes';
  return `Vence en ${months} meses`;
}

/**
 * Clase de gradiente para barra según porcentaje
 */
export function getProgressGradientClass(percent) {
  if (percent >= 100) return 'progress--complete';
  if (percent >= 71) return 'progress--high';
  if (percent >= 31) return 'progress--mid';
  return 'progress--low';
}

/**
 * Resumen global de objetivos
 */
export function getGoalsSummary(goals) {
  const active = goals.filter((g) => g.currentAmount < g.targetAmount);
  const saved = goals.reduce((s, g) => s + (g.currentAmount || 0), 0);
  const targets = goals.reduce((s, g) => s + (g.targetAmount || 0), 0);
  const percent = targets > 0 ? (saved / targets) * 100 : 0;
  return { activeCount: active.length, saved, targets, percent };
}

/**
 * Mensaje de proyección inteligente
 */
export function getProjectionMessage(goal, formatMoney) {
  const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
  if (remaining <= 0) return '¡Meta alcanzada!';
  const rate = getMonthlyContributionRate(goal.contributions || []);
  if (rate <= 0) {
    return 'Agrega contribuciones para ver una proyección.';
  }
  const est = getEstimatedCompletionDate(goal);
  if (!est) return '';
  const dateStr = est.toLocaleDateString('es-PA', { month: 'long', year: 'numeric' });
  return `A tu ritmo de ahorro (${formatMoney(rate)}/mes), lo alcanzarás en ${dateStr}`;
}
