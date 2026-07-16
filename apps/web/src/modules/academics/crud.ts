/**
 * Small CRUD factory shared by the Phase 2 academics modules.
 * Each entity gets a thin service + React Query hooks with almost no boilerplate,
 * while keeping the same envelope-unwrapping and query-key conventions as the
 * Phase 1 users module.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query';
import {
  getOne,
  getPage,
  postOne,
  patchOne,
  deleteVoid,
  type Page,
} from '@/services/api';

/** Drop undefined/null/empty values so they don't hit the query string. */
export function serializeParams(
  params: Record<string, unknown>,
): Record<string, unknown> {
  const q: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    q[key] = value;
  }
  return q;
}

export interface CrudService<T, C, U> {
  list(params: Record<string, unknown>): Promise<Page<T>>;
  get(id: string): Promise<T>;
  create(body: C): Promise<T>;
  update(id: string, body: U): Promise<T>;
  remove(id: string): Promise<void>;
}

export function createCrudService<T, C, U>(base: string): CrudService<T, C, U> {
  return {
    list: (params) => getPage<T>(base, { params: serializeParams(params) }),
    get: (id) => getOne<T>(`${base}/${id}`),
    create: (body) => postOne<T, C>(base, body),
    update: (id, body) => patchOne<T, U>(`${base}/${id}`, body),
    remove: (id) => deleteVoid(`${base}/${id}`),
  };
}

export function createCrudHooks<T, C, U, P>(
  root: string,
  service: CrudService<T, C, U>,
) {
  const keys = {
    all: [root] as const,
    list: (params: P) => [root, 'list', params] as const,
    detail: (id: string) => [root, 'detail', id] as const,
  };

  const useList = (params: P) =>
    useQuery({
      queryKey: keys.list(params),
      queryFn: () => service.list(params as Record<string, unknown>),
      placeholderData: keepPreviousData,
    });

  const useOne = (id: string | undefined) =>
    useQuery({
      queryKey: keys.detail(id ?? ''),
      queryFn: () => service.get(id as string),
      enabled: !!id,
    });

  const useCreate = () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: (body: C) => service.create(body),
      onSuccess: () => qc.invalidateQueries({ queryKey: keys.all }),
    });
  };

  const useUpdate = () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: ({ id, body }: { id: string; body: U }) =>
        service.update(id, body),
      onSuccess: () => qc.invalidateQueries({ queryKey: keys.all }),
    });
  };

  const useDelete = () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: (id: string) => service.remove(id),
      onSuccess: () => qc.invalidateQueries({ queryKey: keys.all }),
    });
  };

  return { keys, useList, useOne, useCreate, useUpdate, useDelete };
}
