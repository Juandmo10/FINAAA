/**
 * charts.js — Gráficas Chart.js con tema oscuro Fina
 */

const CHART_COLORS = {
  income: '#4ADE80',
  expense: '#F87171',
  grid: 'rgba(255,255,255,0.06)',
  text: '#8884A0',
  palette: ['#6C63FF', '#A78BFA', '#4ADE80', '#60A5FA', '#F87171', '#FCD34D', '#FB923C', '#F472B6', '#38BDF8', '#C084FC', '#EC4899', '#8884A0'],
};

let barChartInstance = null;
let donutChartInstance = null;

const defaultFont = {
  family: "'Plus Jakarta Sans', sans-serif",
  size: 11,
};

/** Opciones base tema oscuro */
function baseOptions(extra = {}) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1C1C26',
        titleColor: '#F1F1F3',
        bodyColor: '#8884A0',
        borderColor: 'rgba(255,255,255,0.1)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 12,
        displayColors: true,
      },
    },
    ...extra,
  };
}

/**
 * Gráfica de barras agrupadas — últimos 6 meses
 */
export function renderBarChart(canvas, data, formatMoney) {
  if (!canvas || typeof Chart === 'undefined') return null;
  if (barChartInstance) {
    barChartInstance.destroy();
    barChartInstance = null;
  }

  barChartInstance = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: data.map((d) => d.label),
      datasets: [
        {
          label: 'Ingresos',
          data: data.map((d) => d.income),
          backgroundColor: CHART_COLORS.income,
          borderRadius: 6,
          borderSkipped: false,
        },
        {
          label: 'Egresos',
          data: data.map((d) => d.expense),
          backgroundColor: CHART_COLORS.expense,
          borderRadius: 6,
          borderSkipped: false,
        },
      ],
    },
    options: baseOptions({
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: CHART_COLORS.text, font: defaultFont },
          border: { display: false },
        },
        y: {
          grid: { color: CHART_COLORS.grid },
          ticks: {
            color: CHART_COLORS.text,
            font: defaultFont,
            callback: (v) => formatMoney(v, true),
          },
          border: { display: false },
        },
      },
      plugins: {
        ...baseOptions().plugins,
        legend: {
          display: true,
          position: 'top',
          align: 'end',
          labels: {
            color: CHART_COLORS.text,
            font: defaultFont,
            boxWidth: 8,
            boxHeight: 8,
            usePointStyle: true,
          },
        },
        tooltip: {
          ...baseOptions().plugins.tooltip,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${formatMoney(ctx.raw)}`,
          },
        },
      },
      animation: { duration: 800, easing: 'easeOutQuart' },
    }),
  });
  return barChartInstance;
}

/**
 * Gráfica donut — distribución de egresos por categoría
 */
export function renderDonutChart(canvas, categoryData, formatMoney) {
  if (!canvas || typeof Chart === 'undefined') return null;
  if (donutChartInstance) {
    donutChartInstance.destroy();
    donutChartInstance = null;
  }

  const labels = categoryData.map((d) => d.name);
  const values = categoryData.map((d) => d.amount);
  const total = values.reduce((a, b) => a + b, 0);

  donutChartInstance = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: CHART_COLORS.palette.slice(0, labels.length),
        borderWidth: 0,
        hoverOffset: 6,
      }],
    },
    options: baseOptions({
      cutout: '72%',
      plugins: {
        ...baseOptions().plugins,
        tooltip: {
          ...baseOptions().plugins.tooltip,
          callbacks: {
            label: (ctx) => {
              const pct = total ? ((ctx.raw / total) * 100).toFixed(1) : 0;
              return `${ctx.label}: ${formatMoney(ctx.raw)} (${pct}%)`;
            },
          },
        },
      },
      animation: { animateRotate: true, duration: 900 },
    }),
  });
  return { chart: donutChartInstance, total };
}

export function destroyCharts() {
  if (barChartInstance) barChartInstance.destroy();
  if (donutChartInstance) donutChartInstance.destroy();
  barChartInstance = null;
  donutChartInstance = null;
}

export { CHART_COLORS };
