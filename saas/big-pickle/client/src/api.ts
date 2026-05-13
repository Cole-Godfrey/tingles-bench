const BASE_URL = '/api';

function getToken(): string | null {
  return localStorage.getItem('token');
}

async function request(path: string, options: RequestInit = {}) {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (res.status === 401 || res.status === 403) {
    localStorage.removeItem('token');
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export function login(email: string, password: string) {
  return request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
}

export function register(email: string, password: string) {
  return request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) });
}

export function getMe() {
  return request('/auth/me');
}

export function getLinks() {
  return request('/links');
}

export function createLink(target_url: string, title?: string) {
  return request('/links', { method: 'POST', body: JSON.stringify({ target_url, title }) });
}

export function getLink(id: string) {
  return request(`/links/${id}`);
}

export function updateLink(id: string, data: { target_url?: string; title?: string }) {
  return request(`/links/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export function deleteLink(id: string) {
  return request(`/links/${id}`, { method: 'DELETE' });
}
