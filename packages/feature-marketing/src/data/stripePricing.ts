export type PaidTierCode = 'STARTER' | 'PRO' | 'AGENCY';

export interface StripePriceQuote {
  planCode: PaidTierCode;
  priceId: string;
  formattedPrice: string;
}

export interface StripePriceFetchResult {
  prices: Partial<Record<PaidTierCode, StripePriceQuote>>;
  error: string | null;
}

interface BillingPlanApiItem {
  plan: string;
  label?: string;
  priceGbp?: number;
  monthlyLimit?: number;
}

const PAID_TIERS: PaidTierCode[] = ['STARTER', 'PRO', 'AGENCY'];

export async function fetchStripePrices(
  endpoint = '/api/billing/plans'
): Promise<StripePriceFetchResult> {
  try {
    const res = await fetch(endpoint, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
      return {
        prices: {},
        error: `Billing plans fetch failed (${res.status}). Check that vouchflow-backend is running on port 3000.`,
      };
    }

    const data = (await res.json()) as {
      plans?: BillingPlanApiItem[];
      error?: string;
    };

    if (data.error) {
      return { prices: {}, error: data.error };
    }

    const prices: Partial<Record<PaidTierCode, StripePriceQuote>> = {};
    for (const item of data.plans ?? []) {
      const code = item.plan as PaidTierCode;
      if (PAID_TIERS.includes(code) && typeof item.priceGbp === 'number') {
        prices[code] = {
          planCode: code,
          priceId: '',
          formattedPrice: `£${item.priceGbp}`,
        };
      }
    }

    if (!prices.STARTER && !prices.PRO && !prices.AGENCY) {
      return {
        prices: {},
        error: 'No paid plan prices returned from /api/billing/plans.',
      };
    }

    return { prices, error: null };
  } catch {
    return {
      prices: {},
      error: 'Unable to fetch billing plans. Check that vouchflow-backend is reachable on localhost:3000.',
    };
  }
}
