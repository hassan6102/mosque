import { useCallback, useEffect, useRef, useState } from 'react';

/** يشغّل دالة غير متزامنة عند التحميل ويعيد {data, loading, error, reload} */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    fnRef.current()
      .then((data) => !cancelled && setState({ data, loading: false, error: null }))
      .catch((error) => !cancelled && setState({ data: null, loading: false, error }));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}

/** قائمة مرقّمة بزر «تحميل المزيد». fetchPage(after) => {items,cursor,hasMore} */
export function usePaged(fetchPage, deps = []) {
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fetchPage);
  fnRef.current = fetchPage;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fnRef.current(null)
      .then((r) => {
        if (cancelled) return;
        setItems(r.items); setCursor(r.cursor); setHasMore(r.hasMore); setLoading(false);
      })
      .catch((e) => { if (!cancelled) { setError(e); setLoading(false); } });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const r = await fnRef.current(cursor);
      setItems((p) => [...p, ...r.items]); setCursor(r.cursor); setHasMore(r.hasMore);
    } catch (e) { setError(e); } finally { setLoadingMore(false); }
  };
  return { items, setItems, hasMore, loading, loadingMore, error, loadMore, reload: () => setTick((t) => t + 1) };
}

import { getById } from '../services/db';

/** يجلب مستندًا واحدًا. غير المنشور أو غير الموجود يُعاد كـ null (ليظهر 404). */
export function useDoc(col, id) {
  return useAsync(async () => {
    try {
      const d = await getById(col, id);
      return d && d.published === false ? null : d; // دفاع إضافي: القواعد هي الحماية الأساسية
    } catch (e) {
      if (e?.code === 'permission-denied') return null;
      throw e;
    }
  }, [col, id]);
}
