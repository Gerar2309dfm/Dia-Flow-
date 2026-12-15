import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { HttpError } from './validation.mjs';

export const MAX_RECEIPT_BYTES = 3 * 1024 * 1024;
export function bodyLimit(method, path) {
  return (method === 'POST' && path === '/api/records') || (method === 'PATCH' && /^\/api\/records\/[a-f0-9-]{36}$/.test(path)) ? 4 * 1024 * 1024 + 32768 : 32768;
}
export function parseReceipt(value) {
  if (!value || typeof value !== 'object') throw new HttpError(400, 'Comprobante inválido.');
  const { data, type } = value;
  if (typeof data !== 'string' || !data.length || data.length > 4 * Math.ceil(MAX_RECEIPT_BYTES / 3)) throw new HttpError(400, 'El comprobante debe pesar máximo 3 MB.');
  const bytes = Buffer.from(data, 'base64');
  if (!bytes.length || bytes.length > MAX_RECEIPT_BYTES || bytes.toString('base64') !== data) throw new HttpError(400, 'Comprobante inválido.');
  const signatures = {
    'application/pdf': b => b.subarray(0, 5).toString() === '%PDF-',
    'image/jpeg': b => b.subarray(0, 3).equals(Buffer.from([255,216,255])),
    'image/png': b => b.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])),
  };
  if (!Object.hasOwn(signatures, type) || !signatures[type](bytes)) throw new HttpError(400, 'Selecciona un PDF, JPG o PNG válido.');
  const ext = {'application/pdf':'.pdf','image/jpeg':'.jpg','image/png':'.png'}[type];
  const base = (typeof value.name === 'string' ? value.name : 'comprobante').split(/[\\/]/).pop().replace(/[\x00-\x1f\x7f]/g, '').replace(/\.[^.]*$/, '').trim().slice(0, 100) || 'comprobante';
  return { bytes, metadata: { id: randomUUID(), name: base + ext, type, size: bytes.length } };
}
const key = (user, receipt) => `${user}/${receipt.id}`;
export function localReceipts(directory) {
  const path = (user, receipt) => resolve(directory, key(user, receipt));
  return {
    async put(user, receipt, bytes) { const file = path(user, receipt); await mkdir(dirname(file), { recursive: true, mode: 0o700 }); await writeFile(file, bytes, { mode: 0o600, flag: 'wx' }); },
    async get(user, receipt) { return readFile(path(user, receipt)); },
    async remove(user, receipt) { await rm(path(user, receipt), { force: true }); },
  };
}
export async function s3Receipts(bucket) {
  const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = await import('@aws-sdk/client-s3');
  const s3 = new S3Client({});
  return {
    async put(user, receipt, bytes) { await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key(user, receipt), Body: bytes, ContentType: receipt.type, ServerSideEncryption: 'AES256' })); },
    async get(user, receipt) { const result = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key(user, receipt) })); return Buffer.from(await result.Body.transformToByteArray()); },
    async remove(user, receipt) { await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key(user, receipt) })); },
  };
}
