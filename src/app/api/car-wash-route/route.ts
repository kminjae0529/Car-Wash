import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiSuccess, apiZodError } from '@/lib/api-response';
import { estimateDriveMinutes } from '@/lib/car-wash-map-utils';
import { calculateDistanceKm } from '@/server/car-wash-service';

export const dynamic = 'force-dynamic';

const RouteQuerySchema = z.object({
  fromLat: z.coerce.number().finite().min(-90).max(90),
  fromLng: z.coerce.number().finite().min(-180).max(180),
  toLat: z.coerce.number().finite().min(-90).max(90),
  toLng: z.coerce.number().finite().min(-180).max(180),
});

interface OsrmRouteResponse {
  code?: string;
  routes?: Array<{
    distance?: number;
    duration?: number;
    geometry?: {
      type?: string;
      coordinates?: Array<[number, number]>;
    };
  }>;
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const parsed = RouteQuerySchema.safeParse({
    fromLat: sp.get('fromLat') ?? undefined,
    fromLng: sp.get('fromLng') ?? undefined,
    toLat: sp.get('toLat') ?? undefined,
    toLng: sp.get('toLng') ?? undefined,
  });

  if (!parsed.success) {
    return apiZodError(parsed.error, '출발지/목적지 좌표가 올바르지 않습니다.');
  }

  const { fromLat, fromLng, toLat, toLng } = parsed.data;

  try {
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${fromLng.toFixed(6)},${fromLat.toFixed(6)};${toLng.toFixed(6)},${toLat.toFixed(6)}?overview=full&geometries=geojson`;
    const res = await fetch(osrmUrl, {
      headers: {
        'User-Agent': 'CarWashGuideWebApp/1.0',
      },
      signal: AbortSignal.timeout(4000),
      cache: 'no-store',
    });

    if (res.ok) {
      const json = (await res.json()) as OsrmRouteResponse;
      const route = json.routes?.[0];
      if (
        json.code === 'Ok' &&
        route &&
        typeof route.distance === 'number' &&
        typeof route.duration === 'number' &&
        Array.isArray(route.geometry?.coordinates) &&
        route.geometry.coordinates.length >= 2
      ) {
        return apiSuccess({
          source: 'osrm_live' as const,
          distanceKm: Math.round((route.distance / 1000) * 10) / 10,
          durationMin: Math.max(1, Math.round(route.duration / 60)),
          // [lng, lat][]
          coordinates: route.geometry.coordinates,
        });
      }
    }
  } catch {
    // Graceful straight-line fallback
  }

  const straightKm = calculateDistanceKm(fromLat, fromLng, toLat, toLng);
  return apiSuccess({
    source: 'estimated' as const,
    distanceKm: straightKm,
    durationMin: estimateDriveMinutes(straightKm),
    coordinates: [
      [fromLng, fromLat],
      [toLng, toLat],
    ] as Array<[number, number]>,
  });
}
