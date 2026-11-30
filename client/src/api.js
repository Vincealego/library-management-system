const API_URL = import.meta.env.VITE_API_URL;

// Small helper: calls the API with the saved login token and
// turns error responses into readable Error messages.
export async function apiFetch(path, { token, method = 'GET', body } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401) throw new Error('Your session has expired. Please log in again.');
    if (res.status === 403) throw new Error('You do not have permission to do that.');
    const message = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
    throw new Error(message || 'Something went wrong. Please try again.');
  }
  return data;
}

export const formatDateTime = (value) => (value ? new Date(value).toLocaleString() : '-');
export const formatMoney = (value) => `$${Number(value ?? 0).toFixed(2)}`;
