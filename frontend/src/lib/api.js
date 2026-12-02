// Thin wrapper around fetch for the existing YorkStore REST API.
const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8080';

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* response was not JSON */ }
  if (!res.ok) {
    throw new Error(data?.error || data?.message || res.statusText || 'Request failed');
  }
  return data;
}
