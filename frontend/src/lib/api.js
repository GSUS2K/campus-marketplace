const configuredApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '');
export const API_BASE = configuredApiUrl || 'http://localhost:3001';

export async function requestJson(path, options = {}, timeoutMs = 8000) {
  if (import.meta.env.PROD && !import.meta.env.VITE_API_URL) {
    throw new Error('Live marketplace service is not connected yet. Use Preview Mode or configure VITE_API_URL.');
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE}${path}`, { ...options, signal: controller.signal });
    const raw = await response.text();
    let data = {};

    try {
      data = raw ? JSON.parse(raw) : {};
    } catch (_error) {
      data = {
        msg: raw.trim().startsWith('<')
          ? 'The marketplace service returned an invalid response. Please try again shortly.'
          : raw || 'Unexpected server response.'
      };
    }

    return { response, data };
  } catch (error) {
    const msg = error.name === 'AbortError' ? 'The marketplace service is taking too long to respond.' : 'The marketplace service is unavailable right now.';
    return { response: { ok: false, status: 503 }, data: { msg } };
  } finally {
    window.clearTimeout(timeout);
  }
}
