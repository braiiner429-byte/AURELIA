import { useEffect, useState } from 'react';
import { individualPlayPath } from './playIndividualApi';

export function usePlayParticipationUrl(slug: string) {
  const [origin, setOrigin] = useState(window.location.origin);
  useEffect(() => {
    if (!import.meta.env.DEV || !['localhost', '127.0.0.1'].includes(window.location.hostname)) return;
    const request = new AbortController();
    void fetch('/__aurevia_local_sync/info', { signal: request.signal }).then(async (response) => {
      if (!response.ok) return;
      const info: { lanIps?: string[] } = await response.json();
      const address = info.lanIps?.find((ip) => /^\d{1,3}(\.\d{1,3}){3}$/.test(ip));
      if (!address || request.signal.aborted) return;
      const url = new URL(window.location.origin);
      url.hostname = address;
      setOrigin(url.origin);
    }).catch(() => undefined);
    return () => request.abort();
  }, []);
  return new URL(individualPlayPath(slug), origin).href;
}
