import type { NextRequest } from 'next/server';
import { apiSuccess, apiZodError } from '@/lib/api-response';
import { searchNearbyCarWashes } from '@/server/car-wash-service';
import { CarWashSearchQuerySchema } from '@/types/wash';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const parsed = CarWashSearchQuerySchema.safeParse({
    lat: searchParams.get('lat') ?? undefined,
    lng: searchParams.get('lng') ?? undefined,
    washType: searchParams.get('washType') ?? undefined,
    sortBy: searchParams.get('sortBy') ?? undefined,
    radiusKm: searchParams.get('radiusKm') ?? undefined,
    liveOsm: searchParams.get('liveOsm') ?? undefined,
    areaQuery: searchParams.get('areaQuery') ?? undefined,
  });

  if (!parsed.success) {
    return apiZodError(
      parsed.error,
      '위치 좌표(lat, lng) 또는 검색 필터 파라미터가 올바르지 않습니다.',
    );
  }

  const result = await searchNearbyCarWashes(parsed.data);
  return apiSuccess(result);
}
