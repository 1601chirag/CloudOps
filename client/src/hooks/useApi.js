import { useCallback, useEffect, useState } from 'react';

export function useApi(request, params, { refreshMs } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: true, stale: false });
  const [reloadCount, setReloadCount] = useState(0);
  const paramsKey = JSON.stringify(params);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let timer;

    async function load(isRefresh) {
      try {
        const data = await request(JSON.parse(paramsKey), signal);
        if (signal.aborted) return;
        setState({ data, error: null, loading: false, stale: false, updatedAt: Date.now() });
      } catch (error) {
        if (signal.aborted) return;
        setState((current) =>
          isRefresh && current.data
            ? { ...current, stale: true }
            : { data: null, error, loading: false, stale: false },
        );
      }
      if (refreshMs) timer = setTimeout(refresh, refreshMs);
    }

    function refresh() {
      if (document.hidden) timer = setTimeout(refresh, refreshMs);
      else load(true);
    }

    setState((current) => ({ ...current, loading: true }));
    load(false);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [request, paramsKey, reloadCount, refreshMs]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  return { ...state, reload };
}
