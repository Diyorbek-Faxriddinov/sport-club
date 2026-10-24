import type { Api, ApiOptions } from './contract';
import { ApiError } from './errors';

type Query = Record<string, string | number | boolean | null | undefined>;

/** Haqiqiy backend uchun REST klient (VITE_API_MODE=http). */
export function createHttpApi(baseUrl: string, opts: ApiOptions): Api {
  async function request<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
    const qs = query
      ? Object.entries(query)
          .filter(([, v]) => v !== undefined && v !== null && v !== '')
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
          .join('&')
      : '';
    const token = opts.getToken();
    const res = await fetch(`${baseUrl}${path}${qs ? `?${qs}` : ''}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (res.status === 204) return undefined as T;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && token) opts.onUnauthorized();
      throw new ApiError(res.status, (data as { error?: string }).error ?? 'Server xatosi', data);
    }
    return data as T;
  }

  const get = <T>(path: string, query?: Query) => request<T>('GET', path, undefined, query);
  const post = <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {});
  const put = <T>(path: string, body: unknown) => request<T>('PUT', path, body);
  const patch = <T>(path: string, body?: unknown) => request<T>('PATCH', path, body ?? {});
  const del = (path: string) => request<void>('DELETE', path);

  return {
    auth: {
      login: (i) => post('/auth/login', i),
      me: () => get('/auth/me'),
      changePassword: (i) => post('/auth/password', i),
    },
    dashboard: {
      summary: () => get('/dashboard/summary'),
      coach: () => get('/dashboard/coach'),
    },
    clients: {
      list: (q) => get('/clients', { ...q }),
      get: (id) => get(`/clients/${id}`),
      create: (i) => post('/clients', i),
      update: (id, i) => put(`/clients/${id}`, i),
      remove: (id) => del(`/clients/${id}`),
    },
    memberships: {
      list: (q) => get('/memberships', { ...q }),
      create: (i) => post('/memberships', i),
      remove: (id) => del(`/memberships/${id}`),
    },
    plans: {
      list: () => get('/plans'),
      create: (i) => post('/plans', i),
      update: (id, i) => put(`/plans/${id}`, i),
      remove: (id) => del(`/plans/${id}`),
    },
    groups: {
      list: () => get('/groups'),
      create: (i) => post('/groups', i),
      update: (id, i) => put(`/groups/${id}`, i),
      remove: (id) => del(`/groups/${id}`),
    },
    classes: {
      list: (q) => get('/classes', { ...q }),
      create: (i) => post('/classes', i),
      update: (id, i) => put(`/classes/${id}`, i),
      remove: (id) => del(`/classes/${id}`),
      roster: (id) => get(`/classes/${id}/roster`),
      saveAttendance: (id, i) => put(`/classes/${id}/attendance`, i),
    },
    payments: {
      list: (q) => get('/payments', { ...q }),
      create: (i) => post('/payments', i),
      markPaid: (id) => patch(`/payments/${id}/paid`),
      remove: (id) => del(`/payments/${id}`),
    },
    reports: {
      overview: (r) => get('/reports/overview', { ...r }),
    },
    users: {
      list: () => get('/users'),
      coaches: () => get('/users/coaches'),
      create: (i) => post('/users', i),
      update: (id, i) => put(`/users/${id}`, i),
    },
    audit: {
      list: (q) => get('/audit', { ...q }),
    },
    portal: {
      me: () => get('/portal/me'),
    },
  };
}
