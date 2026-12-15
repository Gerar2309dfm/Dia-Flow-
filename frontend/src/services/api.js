import { API_BASE } from '../config.js';
let token = '';
export const setToken = value => { token = value; };
export async function api(path, { method = 'GET', body } = {}) { const response = await fetch(`${API_BASE}/api${path}`, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }); let result; try {
    result = await response.json();
}
catch {
    throw Error('No se pudo conectar con el servidor.');
} if (!response.ok) {
    const error = Error(result.error || 'Ocurrió un error.');
    error.status = response.status;
    throw error;
} return result; }
