import { NextResponse } from 'next/server';
import { z } from 'zod';
import { decodeVehicleVin } from '@/server/vin-service';

const VinQuerySchema = z.object({
  vin: z
    .string()
    .trim()
    .regex(/^[A-HJ-NPR-Z0-9]{11,17}$/i, '올바른 11~17자리 차대번호(VIN)를 입력해 주세요.'),
});

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const parsed = VinQuerySchema.safeParse({
      vin: url.searchParams.get('vin') ?? '',
    });
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'VALIDATION_ERROR',
            message:
              parsed.error.issues[0]?.message ??
              '올바른 차대번호(VIN) 형식이 아닙니다.',
          },
        },
        { status: 400 },
      );
    }

    const data = await decodeVehicleVin(parsed.data.vin);
    return NextResponse.json({ ok: true, data }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'NHTSA vPIC 차대번호 조회 중 오류가 발생했습니다.';
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: 'VIN_LOOKUP_FAILED',
          message,
        },
      },
      { status: 502 },
    );
  }
}
