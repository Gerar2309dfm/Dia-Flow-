export class HttpError extends Error {
    constructor(status, message) { super(message); this.status = status; }
}
export function text(value, name, max = 120) { if (typeof value !== 'string' || !value.trim() || value.trim().length > max)
    throw new HttpError(400, `${name}: ingresa texto válido (máx. ${max} caracteres).`); return value.trim(); }
export function date(value) { if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    throw new HttpError(400, 'Fecha inválida.'); const d = new Date(`${value}T00:00:00Z`); if (!Number.isFinite(+d) || d.toISOString().slice(0, 10) !== value)
    throw new HttpError(400, 'Fecha inválida.'); return value; }
export function today() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
export function account(body) { const email = text(body.email, 'Correo', 254).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new HttpError(400, 'Correo inválido.'); const password = body.password; if (typeof password !== 'string' || password.length < 10 || password.length > 128)
    throw new HttpError(400, 'La contraseña debe tener entre 10 y 128 caracteres.'); return { email, password }; }
export function record(input) { if (!input || typeof input !== 'object')
    throw new HttpError(400, 'Registro inválido.'); const title = text(input.title, 'Descripción'), day = date(input.date); if (input.kind === 'task') {
    const time = input.time || '';
    if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
        throw new HttpError(400, 'Hora inválida.');
    return { kind: 'task', title, date: day, time, done: input.done === true };
} if (['income', 'expense'].includes(input.kind)) {
    const amount = input.amount;
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0 || amount > 100000000)
        throw new HttpError(400, 'Monto inválido.');
    const cents = Math.round(amount * 100);
    if (cents < 1 || Math.abs(amount * 100 - cents) > 0.000001)
        throw new HttpError(400, 'Usa máximo dos decimales.');
    return { kind: input.kind, title, date: day, cents, category: typeof input.category === 'string' && input.category.trim() ? text(input.category, 'Categoría', 50) : 'General' };
} throw new HttpError(400, 'Tipo de registro inválido.'); }
export function publicRecord({ pk, sk, ...r }) { return r; }
