import api from '../services/api';

// Authenticated file download (a plain <a href> can't send the bearer token).
export async function downloadFile(url, fallbackName) {
  const res = await api.get(url, { responseType: 'blob' });
  const cd = res.headers['content-disposition'] || '';
  const name = /filename="?([^";]+)"?/.exec(cd)?.[1] || fallbackName;
  const href = URL.createObjectURL(res.data);
  const a = document.createElement('a'); a.href = href; a.download = name; a.click();
  URL.revokeObjectURL(href);
}
