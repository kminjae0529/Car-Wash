import { CURATED_CAR_WASHES } from '@/data/car-washes';
import type {
  CarWashPlace,
  CarWashSearchQuery,
  CarWashSearchResult,
  CarWashType,
} from '@/types/wash';

const EARTH_RADIUS_KM = 6371;
const OVERPASS_API_URL = 'https://overpass-api.de/api/interpreter';

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

function buildNaverMapUrl(name: string, address: string): string {
  const query = encodeURIComponent(`${name} ${address}`.trim());
  return `https://map.naver.com/p/search/${query}`;
}

function buildKakaoMapUrl(name: string, lat: number, lng: number): string {
  const query = encodeURIComponent(name.trim());
  return `https://map.kakao.com/link/map/${query},${lat},${lng}`;
}

interface OsmElement {
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string | undefined>;
}

interface OsmResponse {
  elements?: OsmElement[];
}

function inferWashTypesFromOsm(tags: Record<string, string | undefined>): CarWashType[] {
  const types: CarWashType[] = [];
  const nameLower = (tags.name ?? '').toLowerCase();
  const selfFlag = tags.self_service;
  const autoFlag = tags.automated;

  if (
    selfFlag === 'yes' ||
    nameLower.includes('셀프') ||
    nameLower.includes('워시존') ||
    nameLower.includes('self')
  ) {
    types.push('self');
  }
  if (
    autoFlag === 'yes' ||
    nameLower.includes('자동') ||
    nameLower.includes('노터치') ||
    nameLower.includes('컴인워시') ||
    nameLower.includes('주유소')
  ) {
    types.push('automatic');
  }
  if (
    nameLower.includes('손세차') ||
    nameLower.includes('스팀') ||
    nameLower.includes('디테일') ||
    types.length === 0
  ) {
    types.push('hand');
  }
  return Array.from(new Set(types));
}

async function fetchOsmNearbyCarWashes(
  lat: number,
  lng: number,
  radiusKm: number,
): Promise<CarWashPlace[]> {
  const radiusMeters = Math.min(Math.round(radiusKm * 1000), 10000);
  const overpassQuery = `[out:json][timeout:3];(node["amenity"="car_wash"](around:${radiusMeters},${lat},${lng});way["amenity"="car_wash"](around:${radiusMeters},${lat},${lng}););out center 12;`;

  try {
    const response = await fetch(OVERPASS_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      },
      body: `data=${encodeURIComponent(overpassQuery)}`,
      signal: AbortSignal.timeout(3000),
      cache: 'no-store',
    });

    if (!response.ok) {
      return [];
    }

    const payload = (await response.json()) as OsmResponse;
    const elements = Array.isArray(payload.elements) ? payload.elements : [];
    const results: CarWashPlace[] = [];

    for (const el of elements) {
      const elLat = el.lat ?? el.center?.lat;
      const elLng = el.lon ?? el.center?.lon;
      const tags = el.tags ?? {};
      const name = tags.name?.trim();
      if (elLat === undefined || elLng === undefined || !name) {
        continue;
      }

      const washTypes = inferWashTypesFromOsm(tags);
      const addressParts = [
        tags['addr:city'],
        tags['addr:district'],
        tags['addr:street'],
        tags['addr:housenumber'],
      ].filter((part): part is string => Boolean(part && part.trim().length > 0));
      const address =
        addressParts.length > 0
          ? addressParts.join(' ')
          : tags['addr:full']?.trim() || '주변 지도 위치 (상세 주소 지도 확인)';

      const isHandOrSelf = washTypes.includes('hand') || washTypes.includes('self');
      results.push({
        id: `osm-${el.id}`,
        name,
        washTypes,
        rating: null,
        reviewCount: 0,
        address,
        region: '주변 실시간 검색',
        lat: elLat,
        lng: elLng,
        distanceKm: calculateDistanceKm(lat, lng, elLat, elLng),
        hours: tags.opening_hours?.trim() || '운영시간 지도 확인',
        priceSummary: '현장/지도 가격 확인',
        features: ['OpenStreetMap 실시간 위치'],
        matteSafe: isHandOrSelf,
        ppfSafe: isHandOrSelf || name.includes('노터치'),
        dataSource: 'osm_live',
        naverMapUrl: buildNaverMapUrl(name, address),
        kakaoMapUrl: buildKakaoMapUrl(name, elLat, elLng),
      });
    }

    return results;
  } catch {
    return [];
  }
}

export async function searchNearbyCarWashes(
  query: CarWashSearchQuery,
): Promise<CarWashSearchResult> {
  const { lat, lng, washType, sortBy, radiusKm, liveOsm } = query;

  const curatedPlaces: CarWashPlace[] = CURATED_CAR_WASHES.map((seed) => ({
    ...seed,
    washTypes: [...seed.washTypes],
    features: [...seed.features],
    distanceKm: calculateDistanceKm(lat, lng, seed.lat, seed.lng),
    dataSource: 'curated',
    naverMapUrl: buildNaverMapUrl(seed.name, seed.address),
    kakaoMapUrl: buildKakaoMapUrl(seed.name, seed.lat, seed.lng),
  }));

  let livePlaces: CarWashPlace[] = [];
  if (liveOsm === '1') {
    livePlaces = await fetchOsmNearbyCarWashes(lat, lng, radiusKm);
  }

  // Merge and deduplicate by normalized name proximity
  const merged: CarWashPlace[] = [...curatedPlaces];
  for (const live of livePlaces) {
    const duplicate = merged.some(
      (existing) =>
        existing.name.replace(/\s+/g, '') === live.name.replace(/\s+/g, '') ||
        calculateDistanceKm(existing.lat, existing.lng, live.lat, live.lng) < 0.15,
    );
    if (!duplicate) {
      merged.push(live);
    }
  }

  const typeFiltered =
    washType === 'all'
      ? merged
      : merged.filter((place) => place.washTypes.includes(washType));

  const withinRadius = typeFiltered.filter((place) => place.distanceKm <= radiusKm);
  // If user is in a region with no places inside radiusKm, still show nearest 6 matches
  const candidatePlaces =
    withinRadius.length > 0
      ? withinRadius
      : [...typeFiltered]
          .sort((a, b) => a.distanceKm - b.distanceKm)
          .slice(0, 6);

  const sorted = [...candidatePlaces].sort((a, b) => {
    if (sortBy === 'rating') {
      const ratingA = a.rating ?? -1;
      const ratingB = b.rating ?? -1;
      if (ratingB !== ratingA) {
        return ratingB - ratingA;
      }
      if (b.reviewCount !== a.reviewCount) {
        return b.reviewCount - a.reviewCount;
      }
      return a.distanceKm - b.distanceKm;
    }
    if (a.distanceKm !== b.distanceKm) {
      return a.distanceKm - b.distanceKm;
    }
    return (b.rating ?? 0) - (a.rating ?? 0);
  });

  return {
    center: { lat, lng },
    washTypeFilter: washType,
    sortBy,
    radiusKm,
    liveOsmUsed: livePlaces.length > 0,
    totalCount: sorted.length,
    places: sorted,
  };
}
