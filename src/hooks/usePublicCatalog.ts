import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { publicCatalogQueryOptions } from '@/lib/catalogProducts';
import { buildCatalogIndex } from '@/lib/catalogSearch';

export function usePublicCatalog(options: { enabled?: boolean; retry?: boolean | number } = {}) {
  return useQuery({ ...publicCatalogQueryOptions, ...options });
}

export function useCatalogIndex(options: { enabled?: boolean; retry?: boolean | number } = {}) {
  const query = usePublicCatalog(options);
  const index = useMemo(() => buildCatalogIndex(query.data ?? []), [query.data]);
  return { ...query, index };
}
