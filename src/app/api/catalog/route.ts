import type { NextResponse } from 'next/server';
import { apiSuccess } from '@/lib/api-response';
import { getCatalog } from '@/server/catalog-service';
import type { ApiSuccessResponse, CatalogResponse } from '@/types/wash';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<
  NextResponse<ApiSuccessResponse<CatalogResponse>>
> {
  return apiSuccess(getCatalog());
}
