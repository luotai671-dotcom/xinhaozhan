import servicesData from '@/data/services.json';
import rankingOrderData from '@/data/ranking-order.json';

export interface AirportService {
  id: string;
  slug: string;
  name: string;
  isFeatured: boolean;
  badge: string;
  affiliateUrl: string;
  inviteCode: string;
  coupon: string;
  startingPrice: string;
  lineType: string;
  protocol: string;
  summary: string;
}

export interface RankedAirportService extends AirportService {
  rank: number;
  reviewUrl: string;
  goUrl: string;
}

export function getRankedBrands(): RankedAirportService[] {
  const byName = new Map<string, AirportService>(
    (servicesData as AirportService[]).map((item) => [item.name, item])
  );

  return rankingOrderData.order
    .slice()
    .sort((a, b) => a.rank - b.rank)
    .map((entry) => {
      const brand = byName.get(entry.name);
      if (!brand) {
        throw new Error(`Brand "${entry.name}" in ranking-order.json not found in services.json`);
      }
      return {
        ...brand,
        rank: entry.rank,
        reviewUrl: `/airport-reviews/${brand.slug}/`,
        goUrl: `/go/${brand.slug}`,
      };
    });
}

export function getFeaturedBrand(): RankedAirportService {
  const ranked = getRankedBrands();
  const featured = ranked.find((b) => b.isFeatured || b.rank === 1);
  if (!featured) {
    throw new Error('Featured brand (闪电鼠) not found');
  }
  return featured;
}
