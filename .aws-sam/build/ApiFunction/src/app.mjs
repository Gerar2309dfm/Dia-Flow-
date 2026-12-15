import { randomUUID, createHash } from 'node:crypto';
import { hashPassword, verifyPassword, issueToken, verifyToken } from './auth.mjs';
import { account, record, publicRecord, text, HttpError } from './validation.mjs';
import { parseReceipt } from './receipts.mjs';
import { interpret } from './assistant.mjs';
const ok = (body, status = 200) => ({ status, body });
const owner = id => `USER#${id}`;
const emailKey = email => `EMAIL#${email}`;
const digest = s => createHash('sha256').update(s).digest('hex');
export function createApp({ store, secret, receipts }) {
    if (typeof secret !== 'string' || secret.length < 32)
        throw Error('JWT_SECRET debe tener al menos 32 caracteres.');
    async function cleanup(user, attachment) {
        if (!attachment || !receipts) return;
        try { await receipts.remove(user, attachment); } catch (e) { console.error('Receipt cleanup failed:', e.name); }
    }
    async function saveRecord(user, item, input, old, unique = false) {
        let uploaded;
        if (input.receipt !== undefined && item.kind === 'task') throw new HttpError(400, 'Solo los movimientos admiten comprobantes.');
        if (item.kind !== 'task' && old?.receipt && input.receipt === undefined) item.receipt = old.receipt;
        if (input.receipt != null) {
            if (!receipts) throw new HttpError(503, 'Almacenamiento de comprobantes no disponible.');
            const parsed = parseReceipt(input.receipt);
            await receipts.put(user, parsed.metadata, parsed.bytes);
            uploaded = item.receipt = parsed.metadata;
        }
        try {
            if (!await store.put(item, unique)) throw new HttpError(409, 'Registro duplicado.');
        } catch (e) { await cleanup(user, uploaded); throw e; }
        if (old?.receipt && old.receipt.id !== item.receipt?.id) await cleanup(user, old.receipt);
    }
    const dummyHash = hashPassword(randomUUID());
    return async function handle({ method, path, headers = {}, body = {}, ip = 'local' }) {
        try {
            if (!body || typeof body !== 'object' || Array.isArray(body))
                throw new HttpError(400, 'JSON inválido.');
            if (method === 'GET' && path === '/api/health')
                return ok({ status: 'ok', assistant: process.env.BEDROCK_MODEL_ID ? 'bedrock' : 'local' });
            if (method === 'POST' && ['/api/auth/register', '/api/auth/login'].includes(path)) {
                const { email, password } = account(body);
                const bucket = Math.floor(Date.now() / 600000);
                if (!await store.rate(`RATE#${digest(ip)}`, String(bucket), 35, (bucket + 2) * 600))
                    throw new HttpError(429, 'Demasiados intentos. Intenta más tarde.');
                const key = emailKey(email);
                let user = await store.get(key, 'PROFILE');
                if (path.endsWith('register')) {
                    if (user)
                        throw new HttpError(409, 'Este correo ya está registrado.');
                    const name = text(body.name, 'Nombre', 80);
                    user = { pk: key, sk: 'PROFILE', id: randomUUID(), name, email, passwordHash: await hashPassword(password) };
                    if (!await store.put(user, true))
                        throw new HttpError(409, 'Este correo ya está registrado.');
                }
                else {
                    const valid = await verifyPassword(password, user?.passwordHash || await dummyHash);
                    if (!user || !valid)
                        throw new HttpError(401, 'Correo o contraseña incorrectos.');
                }
                return ok({ token: issueToken(user.id, secret), user: { id: user.id, name: user.name, email: user.email } }, path.endsWith('register') ? 201 : 200);
            }
            const token = (headers.authorization || headers.Authorization || '').match(/^Bearer (\S+)$/i)?.[1];
            const id = token && verifyToken(token, secret);
            if (!id)
                throw new HttpError(401, 'Inicia sesión para continuar.');
            const pk = owner(id);
            if (method === 'GET' && path === '/api/records') {
                const records = (await store.list(pk)).filter(r => r.sk.startsWith('RECORD#')).map(publicRecord);
                return ok({ records });
            }
            if (method === 'POST' && path === '/api/records') {
                const r = record(body);
                const item = { ...r, pk, sk: `RECORD#${randomUUID()}`, id: randomUUID(), createdAt: new Date().toISOString() };
                item.sk = `RECORD#${item.id}`;
                await saveRecord(id, item, body, null, true);
                return ok({ record: publicRecord(item) }, 201);
            }
            if (method === 'POST' && path === '/api/records/batch') {
                if (!Array.isArray(body.actions) || !body.actions.length || body.actions.length > 8)
                    throw new HttpError(400, 'Envía entre 1 y 8 registros.');
                if (body.actions.some(a => a && Object.hasOwn(a, 'receipt'))) throw new HttpError(400, 'Adjunta comprobantes desde Cuentas.');
                const items = body.actions.map(a => { const id = randomUUID(); return { ...record(a), pk, sk: `RECORD#${id}`, id, createdAt: new Date().toISOString() }; });
                await store.batch(items);
                return ok({ records: items.map(publicRecord) }, 201);
            }
            const download = path.match(/^\/api\/records\/([a-f0-9-]{36})\/receipt$/);
            if (method === 'GET' && download) {
                const item = await store.get(pk, `RECORD#${download[1]}`);
                if (!item?.receipt) throw new HttpError(404, 'Comprobante no encontrado.');
                if (!receipts) throw new HttpError(503, 'Almacenamiento de comprobantes no disponible.');
                const bytes = await receipts.get(id, item.receipt);
                return ok({ ...item.receipt, data: bytes.toString('base64') });
            }
            const match = path.match(/^\/api\/records\/([a-f0-9-]{36})$/);
            if (match && ['PATCH', 'DELETE'].includes(method)) {
                const sk = `RECORD#${match[1]}`;
                const old = await store.get(pk, sk);
                if (!old)
                    throw new HttpError(404, 'Registro no encontrado.');
                if (method === 'DELETE') {
                    await store.remove(pk, sk);
                    await cleanup(id, old.receipt);
                    return ok({ deleted: true });
                }
                const updated = { pk, sk, id: old.id, createdAt: old.createdAt, ...record(body) };
                await saveRecord(id, updated, body, old);
                return ok({ record: publicRecord(updated) });
            }
            if (method === 'POST' && path === '/api/assistant') {
                const message = text(body.message, 'Mensaje', 1500);
                const bucket = Math.floor(Date.now() / 600000);
                if (!await store.rate(`AI#${id}`, String(bucket), 12, (bucket + 2) * 600))
                    throw new HttpError(429, 'Límite temporal del asistente alcanzado.');
                const rows = await store.list(pk);
                const summary = { incomeCents: 0, expenseCents: 0, pending: 0 };
                for (const r of rows) {
                    if (r.kind === 'income')
                        summary.incomeCents += r.cents;
                    if (r.kind === 'expense')
                        summary.expenseCents += r.cents;
                    if (r.kind === 'task' && !r.done)
                        summary.pending++;
                }
                const result = await interpret(message, summary);
                const actions = result.actions.map(a => { const r = record(a); if (r.kind === 'task')
                    return r; const { cents, ...rest } = r; return { ...rest, amount: cents / 100 }; });
                return ok({ message: result.message.slice(0, 1000), actions, mode: result.mode });
            }
            throw new HttpError(404, 'Ruta no encontrada.');
        }
        catch (e) {
            if (e.status)
                return ok({ error: e.message }, e.status);
            console.error('Request failed:', e.name);
            return ok({ error: 'No se pudo completar la operación.' }, 500);
        }
    };
}
