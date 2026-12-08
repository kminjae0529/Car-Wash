import { CURATED_CAR_WASHES } from '@/data/car-washes';
import { getEnv } from '@/lib/env';
import type {
  CarWashPlace,
  CarWashSearchQuery,
  CarWashSearchResult,
  CarWashType,
} from '@/types/wash';

const EARTH_RADIUS_KM = 6371;
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
] as const;
const NOMINATIM_REVERSE_URL =
  'https://nominatim.openstreetmap.org/reverse';
const NOMINATIM_SEARCH_URL =
  'https://nominatim.openstreetmap.org/search';
const KAKAO_LOCAL_KEYWORD_URL =
  'https://dapi.kakao.com/v2/local/search/keyword.json';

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

interface NominatimReverseResponse {
  display_name?: string;
  address?: {
    city?: string;
    province?: string;
    state?: string;
    county?: string;
    borough?: string;
    suburb?: string;
    quarter?: string;
    neighbourhood?: string;
    town?: string;
    village?: string;
    road?: string;
  };
}

async function reverseGeocodeKoreanLabel(
  lat: number,
  lng: number,
): Promise<string | undefined> {
  try {
    const params = new URLSearchParams({
      format: 'jsonv2',
      lat: String(lat),
      lon: String(lng),
      zoom: '16',
      'accept-language': 'ko',
    });
    const res = await fetch(`${NOMINATIM_REVERSE_URL}?${params.toString()}`, {
      headers: {
        'User-Agent': 'CarWashGuideWebApp/1.0 (https://github.com/minjae0529-blip/Car-Wash)',
      },
      signal: AbortSignal.timeout(3500),
      cache: 'no-store',
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as NominatimReverseResponse;
    const addr = data.address;
    if (addr) {
      const parts = [
        addr.city || addr.province || addr.state,
        addr.borough || addr.county || addr.town,
        addr.suburb || addr.quarter || addr.neighbourhood || addr.village || addr.road,
      ].filter((p): p is string => Boolean(p && p.trim().length > 0));
      const deduped = Array.from(new Set(parts));
      if (deduped.length > 0) {
        return deduped.join(' ');
      }
    }
    return data.display_name?.split(',').slice(0, 3).join(' ').trim() || undefined;
  } catch {
    return undefined;
  }
}

async function fetchOsmNearbyCarWashes(
  lat: number,
  lng: number,
  radiusKm: number,
): Promise<CarWashPlace[]> {
  const radiusMeters = Math.min(Math.max(1500, Math.round(radiusKm * 1000)), 15000);
  const overpassQuery = `[out:json][timeout:7];(node["amenity"="car_wash"](around:${radiusMeters},${lat},${lng});way["amenity"="car_wash"](around:${radiusMeters},${lat},${lng});relation["amenity"="car_wash"](around:${radiusMeters},${lat},${lng});node["shop"="car_detailing"](around:${radiusMeters},${lat},${lng});way["shop"="car_detailing"](around:${radiusMeters},${lat},${lng});node["name"~"세차|워시존|컴인워시|디테일링|스팀세차"](around:${radiusMeters},${lat},${lng});way["name"~"세차|워시존|컴인워시|디테일링|스팀세차"](around:${radiusMeters},${lat},${lng}););out center 36;`;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          'User-Agent': 'CarWashGuideWebApp/1.0',
        },
        body: `data=${encodeURIComponent(overpassQuery)}`,
        signal: AbortSignal.timeout(7500),
        cache: 'no-store',
      });

      if (!response.ok) {
        continue;
      }

      const payload = (await response.json()) as OsmResponse;
      const elements = Array.isArray(payload.elements) ? payload.elements : [];
      const results: CarWashPlace[] = [];
      const seenIds = new Set<string>();

      for (const el of elements) {
        const elLat = el.lat ?? el.center?.lat;
        const elLng = el.lon ?? el.center?.lon;
        const tags = el.tags ?? {};
        const name = tags.name?.trim() || tags['name:ko']?.trim();
        if (elLat === undefined || elLng === undefined || !name) {
          continue;
        }
        const osmKey = `${name}-${elLat.toFixed(4)}-${elLng.toFixed(4)}`;
        if (seenIds.has(osmKey)) {
          continue;
        }
        seenIds.add(osmKey);

        const washTypes = inferWashTypesFromOsm(tags);
        const addressParts = [
          tags['addr:province'] || tags['addr:city'],
          tags['addr:borough'] || tags['addr:district'],
          tags['addr:suburb'] || tags['addr:quarter'],
          tags['addr:street'],
          tags['addr:housenumber'],
        ].filter((part): part is string => Boolean(part && part.trim().length > 0));
        const address =
          addressParts.length > 0
            ? Array.from(new Set(addressParts)).join(' ')
            : tags['addr:full']?.trim() ||
              `위도 ${elLat.toFixed(4)}, 경도 ${elLng.toFixed(4)} (지도에서 상세 주소 확인)`;

        const isHandOrSelf = washTypes.includes('hand') || washTypes.includes('self');
        const features: string[] = ['실시간 위치 검색 (OSM)'];
        if (tags.phone?.trim()) {
          features.push(`☎ ${tags.phone.trim()}`);
        }
        if (tags.self_service === 'yes') {
          features.push('셀프 베이');
        }
        if (tags.opening_hours === '24/7') {
          features.push('24시간 영업');
        }

        results.push({
          id: `osm-${el.id}`,
          name,
          washTypes,
          rating: null,
          reviewCount: 0,
          address,
          region: '내 주변 실시간',
          lat: elLat,
          lng: elLng,
          distanceKm: calculateDistanceKm(lat, lng, elLat, elLng),
          hours:
            tags.opening_hours === '24/7'
              ? '연중무휴 24시간'
              : tags.opening_hours?.trim() || '실시간 영업시간 지도 확인',
          priceSummary: '현장/지도 요금 확인',
          features,
          matteSafe: isHandOrSelf,
          ppfSafe: isHandOrSelf || name.includes('노터치') || name.includes('노브러쉬'),
          dataSource: 'osm_live',
          naverMapUrl: buildNaverMapUrl(name, addressParts.length > 0 ? address : ''),
          kakaoMapUrl: buildKakaoMapUrl(name, elLat, elLng),
        });
      }

      if (results.length > 0) {
        return results;
      }
    } catch {
      // Try next Overpass mirror
    }
  }
  return [];
}

interface KakaoLocalDocument {
  id: string;
  place_name: string;
  category_name?: string;
  phone?: string;
  address_name?: string;
  road_address_name?: string;
  x: string;
  y: string;
  place_url?: string;
  distance?: string;
}

interface KakaoLocalResponse {
  documents?: KakaoLocalDocument[];
}

function inferWashTypesFromText(name: string, category = ''): CarWashType[] {
  const combined = `${name} ${category}`.toLowerCase();
  const types: CarWashType[] = [];
  if (
    combined.includes('셀프') ||
    combined.includes('워시존') ||
    combined.includes('워시팡') ||
    combined.includes('워시홀릭') ||
    combined.includes('self')
  ) {
    types.push('self');
  }
  if (
    combined.includes('자동') ||
    combined.includes('노터치') ||
    combined.includes('노브러쉬') ||
    combined.includes('컴인워시') ||
    combined.includes('주유소')
  ) {
    types.push('automatic');
  }
  if (
    combined.includes('손세차') ||
    combined.includes('스팀') ||
    combined.includes('디테일') ||
    combined.includes('광택') ||
    types.length === 0
  ) {
    types.push('hand');
  }
  return Array.from(new Set(types));
}

async function fetchKakaoNearbyCarWashes(
  lat: number,
  lng: number,
  radiusKm: number,
  apiKey: string,
): Promise<CarWashPlace[]> {
  const radiusMeters = Math.min(Math.max(500, Math.round(radiusKm * 1000)), 20000);
  const params = new URLSearchParams({
    query: '세차장',
    x: String(lng),
    y: String(lat),
    radius: String(radiusMeters),
    sort: 'distance',
    size: '15',
  });

  try {
    const response = await fetch(
      `${KAKAO_LOCAL_KEYWORD_URL}?${params.toString()}`,
      {
        headers: {
          Authorization: `KakaoAK ${apiKey}`,
        },
        signal: AbortSignal.timeout(3500),
        cache: 'no-store',
      },
    );
    if (!response.ok) {
      return [];
    }
    const payload = (await response.json()) as KakaoLocalResponse;
    const docs = Array.isArray(payload.documents) ? payload.documents : [];
    const results: CarWashPlace[] = [];

    for (const doc of docs) {
      const placeLat = Number.parseFloat(doc.y);
      const placeLng = Number.parseFloat(doc.x);
      const name = doc.place_name?.trim();
      if (!name || Number.isNaN(placeLat) || Number.isNaN(placeLng)) {
        continue;
      }
      const washTypes = inferWashTypesFromText(name, doc.category_name);
      const address =
        doc.road_address_name?.trim() ||
        doc.address_name?.trim() ||
        '카카오맵 상세 주소 확인';
      const isHandOrSelf =
        washTypes.includes('hand') || washTypes.includes('self');
      const distKm = doc.distance
        ? Math.round((Number.parseFloat(doc.distance) / 1000) * 10) / 10
        : calculateDistanceKm(lat, lng, placeLat, placeLng);

      const features: string[] = ['카카오 로컬 실시간 영업 정보'];
      if (doc.phone?.trim()) {
        features.push(`☎ ${doc.phone.trim()}`);
      }

      results.push({
        id: `kakao-${doc.id}`,
        name,
        washTypes,
        rating: null,
        reviewCount: 0,
        address,
        region: '카카오 로컬 실시간',
        lat: placeLat,
        lng: placeLng,
        distanceKm: Number.isNaN(distKm)
          ? calculateDistanceKm(lat, lng, placeLat, placeLng)
          : distKm,
        hours: '카카오맵 영업시간 확인',
        priceSummary: '현장/카카오맵 가격 확인',
        features,
        matteSafe: isHandOrSelf,
        ppfSafe: isHandOrSelf || name.includes('노터치') || name.includes('노브러쉬'),
        dataSource: 'kakao_live',
        naverMapUrl: buildNaverMapUrl(name, address),
        kakaoMapUrl: doc.place_url?.trim() || buildKakaoMapUrl(name, placeLat, placeLng),
      });
    }
    return results;
  } catch {
    return [];
  }
}

interface NominatimSearchHit {
  lat?: string;
  lon?: string;
  display_name?: string;
}

async function geocodeKoreanArea(
  areaQuery: string,
): Promise<{ lat: number; lng: number; label: string } | null> {
  const q = areaQuery.trim();
  if (!q) return null;
  try {
    const params = new URLSearchParams({
      format: 'json',
      countrycodes: 'kr',
      limit: '1',
      'accept-language': 'ko',
      q,
    });
    const res = await fetch(`${NOMINATIM_SEARCH_URL}?${params.toString()}`, {
      headers: {
        'User-Agent': 'CarWashGuideWebApp/1.0',
      },
      signal: AbortSignal.timeout(3500),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const hits = (await res.json()) as NominatimSearchHit[];
    const first = hits[0];
    if (!first?.lat || !first?.lon) return null;
    const lat = Number.parseFloat(first.lat);
    const lng = Number.parseFloat(first.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng, label: q };
  } catch {
    return null;
  }
}

export async function searchNearbyCarWashes(
  query: CarWashSearchQuery,
): Promise<CarWashSearchResult> {
  let { lat, lng } = query;
  const { washType, sortBy, radiusKm, liveOsm, areaQuery } = query;
  const { KAKAO_REST_API_KEY } = getEnv();

  let resolvedLocationLabel: string | undefined;

  if (areaQuery && areaQuery.trim().length > 0) {
    const geocoded = await geocodeKoreanArea(areaQuery);
    if (geocoded) {
      lat = geocoded.lat;
      lng = geocoded.lng;
      resolvedLocationLabel = geocoded.label;
    }
  }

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
    const [geoLabel, fetchedPlaces] = await Promise.all([
      resolvedLocationLabel
        ? Promise.resolve(resolvedLocationLabel)
        : reverseGeocodeKoreanLabel(lat, lng),
      KAKAO_REST_API_KEY
        ? fetchKakaoNearbyCarWashes(lat, lng, radiusKm, KAKAO_REST_API_KEY)
        : fetchOsmNearbyCarWashes(lat, lng, radiusKm),
    ]);
    resolvedLocationLabel = geoLabel;
    livePlaces = fetchedPlaces;
    if (livePlaces.length === 0 && KAKAO_REST_API_KEY) {
      livePlaces = await fetchOsmNearbyCarWashes(lat, lng, radiusKm);
    }
  } else if (KAKAO_REST_API_KEY) {
    livePlaces = await fetchKakaoNearbyCarWashes(
      lat,
      lng,
      radiusKm,
      KAKAO_REST_API_KEY,
    );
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
    ...(resolvedLocationLabel ? { resolvedLocationLabel } : {}),
    washTypeFilter: washType,
    sortBy,
    radiusKm,
    liveOsmUsed: livePlaces.length > 0,
    totalCount: sorted.length,
    places: sorted,
  };
}
