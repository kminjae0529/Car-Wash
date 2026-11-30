import type { NextRequest, NextResponse } from 'next/server';
import { apiBadRequest, apiNotFound, apiSuccess } from '@/lib/api-response';
import { getProductGuideById } from '@/server/usage-guide-service';
import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  ProductDetailResponse,
} from '@/types/wash';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
): Promise<
  NextResponse<ApiSuccessResponse<ProductDetailResponse> | ApiErrorResponse>
> {
  const { id } = await context.params;
  const trimmedId = id.trim();

  if (trimmedId.length === 0) {
    return apiBadRequest('제품 ID가 올바르지 않습니다.');
  }

  const product = getProductGuideById(trimmedId);
  if (!product) {
    return apiNotFound(
      `제품을 찾을 수 없습니다: ${trimmedId}`,
      { productId: trimmedId },
      'PRODUCT_NOT_FOUND'
    );
  }

  return apiSuccess<ProductDetailResponse>({ product });
}
