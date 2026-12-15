import { spawn } from 'node:child_process';
import { createServer } from 'vite';
import { setTimeout as delay } from 'node:timers/promises';

const port = process.env.API_PORT || '5174';
const backend = spawn(process.execPath, ['--watch', 'scripts/server.mjs'], {
  stdio: 'inherit', env: { ...process.env, PORT: port, HOST: '127.0.0.1' },
});
let vite;
let stopping = false;
async function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  backend.kill();
  if (vite) await vite.close();
  process.exit(code);
}
backend.on('error', e => { console.error(e); void stop(1); });
backend.on('exit', code => { if (!stopping) void stop(code || 1); });
process.on('SIGINT', () => void stop());
process.on('SIGTERM', () => void stop());
try {
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try { const response = await fetch(`http://127.0.0.1:${port}/api/health`); if (response.ok) { ready = true; break; } } catch {}
    await delay(100);
  }
  if (!ready) throw new Error('No se pudo iniciar el backend local.');
  vite = await createServer();
  await vite.listen();
  vite.printUrls();
} catch (e) { console.error(e); await stop(1); }
