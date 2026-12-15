import { createHmac, randomBytes, scrypt as rawScrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(rawScrypt);
export async function hashPassword(password) { const salt = randomBytes(16).toString('hex'); return `${salt}:${(await scrypt(password, salt, 64)).toString('hex')}`; }
export async function verifyPassword(password, hash) { const [salt, key] = hash.split(':'); const actual = await scrypt(password, salt, 64); const expected = Buffer.from(key, 'hex'); return expected.length === actual.length && timingSafeEqual(actual, expected); }
const encode = x => Buffer.from(JSON.stringify(x)).toString('base64url');
const sign = (value, secret) => createHmac('sha256', secret).update(value).digest('base64url');
export function issueToken(sub, secret) { const now = Math.floor(Date.now() / 1000); const value = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub, iss: 'mi-jornada', aud: 'mi-jornada-api', iat: now, exp: now + 3600 })}`; return `${value}.${sign(value, secret)}`; }
export function verifyToken(token, secret) { try {
    const parts = token.split('.');
    if (parts.length !== 3)
        return null;
    const [h, p, s] = parts;
    const header = JSON.parse(Buffer.from(h, 'base64url'));
    if (header.alg !== 'HS256' || header.typ !== 'JWT')
        return null;
    const a = Buffer.from(s), b = Buffer.from(sign(`${h}.${p}`, secret));
    if (a.length !== b.length || !timingSafeEqual(a, b))
        return null;
    const c = JSON.parse(Buffer.from(p, 'base64url'));
    if (c.iss !== 'mi-jornada' || c.aud !== 'mi-jornada-api' || typeof c.sub !== 'string' || !Number.isInteger(c.exp) || c.exp <= Date.now() / 1000)
        return null;
    return c.sub;
}
catch {
    return null;
} }
