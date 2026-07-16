/** Thin response-unwrap helpers over the axios instance. */
import type { AxiosRequestConfig } from 'axios';
import { api } from './axios';
import type {
  ApiResponse,
  PaginatedResponse,
  PageMeta,
} from '@/types/api';

/** GET a single-resource envelope and return `.data`. */
export async function getOne<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<T> {
  const res = await api.get<ApiResponse<T>>(url, config);
  return res.data.data;
}

export interface Page<T> {
  items: T[];
  meta: PageMeta;
}

/** GET a paginated envelope and return `{ items, meta }`. */
export async function getPage<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<Page<T>> {
  const res = await api.get<PaginatedResponse<T>>(url, config);
  return { items: res.data.data, meta: res.data.meta };
}

/** POST and return the created resource. */
export async function postOne<T, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig,
): Promise<T> {
  const res = await api.post<ApiResponse<T>>(url, body, config);
  return res.data.data;
}

/** PATCH and return the updated resource. */
export async function patchOne<T, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig,
): Promise<T> {
  const res = await api.patch<ApiResponse<T>>(url, body, config);
  return res.data.data;
}

/** POST/DELETE that returns 204 No Content. */
export async function postVoid<B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig,
): Promise<void> {
  await api.post(url, body, config);
}

export async function deleteVoid(
  url: string,
  config?: AxiosRequestConfig,
): Promise<void> {
  await api.delete(url, config);
}
