import { createApp } from './app.mjs';
import { s3Receipts, bodyLimit } from './receipts.mjs';
import { dynamoStore } from './store.mjs';
let app;
export async function handler(event) { app ??= createApp({ store: await dynamoStore(process.env.TABLE_NAME), secret: process.env.JWT_SECRET, receipts: process.env.RECEIPTS_BUCKET ? await s3Receipts(process.env.RECEIPTS_BUCKET) : undefined }); let body = {}; try {
    if (event.body) {
        const raw = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString() : event.body;
        if (Buffer.byteLength(raw) > bodyLimit(event.requestContext.http.method, event.rawPath))
            return response(413, { error: 'Solicitud demasiado grande.' });
        body = JSON.parse(raw);
    }
}
catch {
    return response(400, { error: 'JSON inválido.' });
} const result = await app({ method: event.requestContext.http.method, path: event.rawPath, headers: event.headers, body, ip: event.requestContext.http.sourceIp }); return response(result.status, result.body); }
function response(statusCode, body) { return { statusCode, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }, body: JSON.stringify(body) }; }
