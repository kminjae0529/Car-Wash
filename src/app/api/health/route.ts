import { NextResponse } from 'next/server';
import type { HealthResponse } from '@/types/wash';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<NextResponse<HealthResponse>> {
  const payload: HealthResponse = {
    ok: true,
    service: 'car_wash_guide',
    timestamp: new Date().toISOString(),
  };
  return NextResponse.json(payload, { status: 200 });
}
