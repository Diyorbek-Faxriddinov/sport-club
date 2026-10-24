import { useAuth } from '@/store/auth';
import type { Api, ApiOptions } from './contract';
import { createHttpApi } from './http';
import { createMockApi } from './mock/server';

export const API_MODE: 'mock' | 'http' = import.meta.env.VITE_API_MODE === 'http' ? 'http' : 'mock';

const options: ApiOptions = {
  getToken: () => useAuth.getState().token,
  onUnauthorized: () => useAuth.getState().logout(),
};

export const api: Api = API_MODE === 'http' ? createHttpApi(import.meta.env.VITE_API_URL ?? '/api', options) : createMockApi(options);

export { ApiError, errorMessage } from './errors';
export type { Api } from './contract';
