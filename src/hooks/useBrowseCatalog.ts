import { useCatalogIndex } from '@/hooks/usePublicCatalog';
import { useSavedRetail } from '@/lib/savedRetail';

// Keep recovery rows in a separate cache so quoting, payments and bundles never consume a backup as live data.
export function useBrowseCatalog(options: { retry?: number | boolean } = {retry:1}) {
  const live = useCatalogIndex(options);
  const fallback = !live.data && (live.isError || live.isLoading);
  const saved = useSavedRetail(fallback);
  const cached = fallback ? saved.data : undefined;
  return {
    data: cached?.products ?? live.data,
    index: cached?.index ?? live.index,
    refetch: live.refetch,
    isLoading: !cached && (live.isLoading || (fallback && saved.isLoading)),
    isError: !cached && live.isError && saved.isError,
    archived: !!cached
  };
}
