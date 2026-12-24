import { useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { REFRESH_MS } from '../utils/constants.js';
import { useApi } from './useApi.js';

const PAGE_SIZE = 10;

export function useFilteredList(request, filterNames) {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number.parseInt(searchParams.get('page'), 10) || 1);
  const filters = Object.fromEntries(
    filterNames.map((name) => [name, searchParams.get(name) ?? '']),
  );
  const activeFilters = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
  const list = useApi(request, { ...activeFilters, page, limit: PAGE_SIZE }, { refreshMs: REFRESH_MS });

  const setParam = useCallback(
    (name, value) =>
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (value) next.set(name, value);
          else next.delete(name);
          if (name !== 'page') next.delete('page');
          return next;
        },
        { replace: name !== 'page' },
      ),
    [setSearchParams],
  );

  const lastPage = Math.max(1, list.data?.pagination.totalPages ?? page);
  useEffect(() => {
    if (!list.loading && page > lastPage) setParam('page', String(lastPage));
  }, [list.loading, page, lastPage, setParam]);

  return {
    ...list,
    items: list.data?.data ?? [],
    pagination: list.data?.pagination,
    filters,
    hasFilters: Object.keys(activeFilters).length > 0,
    setFilter: setParam,
    setPage: (nextPage) => setParam('page', String(nextPage)),
    clearFilters: () => setSearchParams({}),
  };
}
