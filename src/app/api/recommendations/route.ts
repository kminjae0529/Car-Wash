import type { NextRequest, NextResponse } from 'next/server';
import {
  apiBadRequest,
  apiNotFound,
  apiSuccess,
  apiZodError,
} from '@/lib/api-response';
import {
  ServiceNotFoundError,
  ServiceValidationError,
} from '@/server/catalog-service';
import { getRecommendations } from '@/server/recommendation-service';
import {
  RecommendationQuerySchema,
  type ApiErrorResponse,
  type ApiSuccessResponse,
  type RecommendationResult,
} from '@/types/wash';

export const dynamic = 'force-dynamic';

function parseSearchParams(url: string): URLSearchParams | null {
  try {
    return new URL(url).searchParams;
  } catch {
    return null;
  }
}

export async function GET(
  request: NextRequest
): Promise<
  NextResponse<ApiSuccessResponse<RecommendationResult> | ApiErrorResponse>
> {
  const searchParams = parseSearchParams(request.url);
  if (!searchParams) {
    return apiBadRequest('요청 URL 형식이 올바르지 않습니다.');
  }

  const rawQuery = {
    vehicleId: searchParams.get('vehicleId') ?? undefined,
    materialId: searchParams.get('materialId') ?? undefined,
    category: searchParams.get('category') ?? undefined,
  };

  const parsed = RecommendationQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    return apiZodError(parsed.error);
  }

  try {
    const result = getRecommendations(parsed.data);
    return apiSuccess(result);
  } catch (error) {
    if (error instanceof ServiceValidationError) {
      return apiZodError(error.zodError, error.message);
    }
    if (error instanceof ServiceNotFoundError) {
      return apiNotFound(error.message, error.details, error.code);
    }
    throw error;
  }
}
