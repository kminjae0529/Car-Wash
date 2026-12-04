import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getWashWeatherIndex } from '@/server/weather-service';

const WeatherQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).default(37.5665),
  lng: z.coerce.number().min(-180).max(180).default(126.978),
});

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const parsed = WeatherQuerySchema.safeParse({
      lat: url.searchParams.get('lat') ?? undefined,
      lng: url.searchParams.get('lng') ?? undefined,
    });
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: '올바른 위도(lat)/경도(lng) 좌표를 입력해 주세요.',
          },
        },
        { status: 400 },
      );
    }

    const data = await getWashWeatherIndex(parsed.data.lat, parsed.data.lng);
    return NextResponse.json({ ok: true, data }, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: 'WEATHER_UNAVAILABLE',
          message: '날씨 정보를 불러오는 중 오류가 발생했습니다.',
        },
      },
      { status: 500 },
    );
  }
}
