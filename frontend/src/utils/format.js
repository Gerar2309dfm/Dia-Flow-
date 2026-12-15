export const money = cents => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(cents / 100);
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const readableDate = s => new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${s}T12:00:00Z`));
export const kindLabel = k => ({ task: 'Actividad', income: 'Ingreso', expense: 'Gasto' })[k];
export function totals(rows) {
  return rows.reduce((acc, r) => { if (r.kind === 'income') acc.income += r.cents; if (r.kind === 'expense') acc.expense += r.cents; return acc; }, { income: 0, expense: 0 });
}
export function editBody(r) { const { cents, ...other } = r; return { ...other, ...(r.kind !== 'task' ? { amount: cents / 100 } : {}) }; }
