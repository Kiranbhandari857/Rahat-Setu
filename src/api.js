// Backend base URL. Uses the same host the page was opened from, so it also works from a phone on the same Wi-Fi.
export const API_URL =
  import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5000`;

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

const json = (method) => (path, body) =>
  request(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });

export const api = {
  get: (path) => request(path),
  post: json('POST'),
  patch: json('PATCH'),
  postForm: (path, form) => request(path, { method: 'POST', body: form }),
};
