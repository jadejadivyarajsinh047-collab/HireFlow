import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../services/api';

// GET helper: { data, loading, error, reload }. Re-runs when `url` changes.
export default function useFetch(url, params) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const key = JSON.stringify(params || {});

  const load = useCallback(() => {
    if (!url) return () => {};
    let live = true;
    setLoading(true); setError('');
    api.get(url, { params: JSON.parse(key) })
      .then((r) => live && setData(r.data))
      .catch((e) => live && setError(errorMessage(e, 'Could not load data.')))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [url, key]);

  useEffect(() => load(), [load]);
  return { data, loading, error, reload: load, setData };
}
