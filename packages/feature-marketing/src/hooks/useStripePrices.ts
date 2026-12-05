import { useCallback, useEffect, useState } from 'react';
import {
  fetchStripePrices,
  PaidTierCode,
  StripePriceQuote,
} from '../data/stripePricing';

export function useStripePrices() {
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [prices, setPrices] = useState<Partial<Record<PaidTierCode, StripePriceQuote>>>({});
  const [attempt, setAttempt] = useState<number>(0);

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchStripePrices()
      .then((result) => {
        if (!active) return;
        setPrices(result.prices);
        setError(result.error);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  return { loading, error, prices, retry };
}
