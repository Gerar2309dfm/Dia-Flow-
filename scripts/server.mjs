import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { randomBytes } from 'node:crypto';
import { createApp } from '../backend/src/app.mjs';
import { localReceipts, bodyLimit } from '../backend/src/receipts.mjs';
import { localStore } from '../backend/src/store.mjs';
const root = resolve('dist');
mkdirSync('.local', { recursive: true });
let secret = process.env.JWT_SECRET;
if (!secret) {
    try {
        secret = readFileSync('.local/jwt-secret', 'utf8');
    }
    catch {
        secret = randomBytes(48).toString('hex');
        writeFileSync('.local/jwt-secret', secret, { mode: 0o600 });
    }
}
const app = createApp({ store: localStore('.local/data.json'), secret, receipts: localReceipts('.local/receipts') });
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
createServer(async (req, res) => { res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'no-referrer'); res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'"); try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path.startsWith('/api/')) {
        let raw = '';
        for await (const chunk of req) {
            raw += chunk;
            if (Buffer.byteLength(raw) > bodyLimit(req.method, path)) {
                res.writeHead(413, { 'Content-Type': 'application/json' });
                return res.end('{"error":"Solicitud demasiado grande."}');
            }
        }
        let body = {};
        try {
            if (raw)
                body = JSON.parse(raw);
        }
        catch {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            return res.end('{"error":"JSON inválido."}');
        }
        const result = await app({ method: req.method, path, headers: req.headers, body, ip: req.socket.remoteAddress });
        res.writeHead(result.status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end(JSON.stringify(result.body));
    }
    const file = resolve(root, `.${decodeURIComponent(path === '/' ? '/index.html' : path)}`);
    if (!file.startsWith(root + sep)) {
        res.writeHead(403);
        return res.end();
    }
    const data = readFileSync(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
    res.end(data);
}
catch {
    res.writeHead(404);
    res.end('No encontrado');
} }).listen(Number(process.env.PORT || 5173), process.env.HOST || '0.0.0.0', () => console.log(`DiaFlow: http://localhost:${process.env.PORT || 5173} (datos locales; asistente local salvo configuración AWS)`));
