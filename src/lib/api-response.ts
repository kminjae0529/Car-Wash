import { NextResponse } from 'next/server';
import type { ZodError } from 'zod';
import type { ApiErrorDetail, ApiErrorResponse, ApiSuccessResponse } from '@/types/wash';

export function apiSuccess<T>(
  data: T,
  status = 200
): NextResponse<ApiSuccessResponse<T>> {
  const payload: ApiSuccessResponse<T> = {
    ok: true,
    data,
  };
  return NextResponse.json(payload, { status });
}

export function apiError(
  code: string,
  message: string,
  status = 400,
  details?: unknown
): NextResponse<ApiErrorResponse> {
  const errorDetail: ApiErrorDetail =
    details !== undefined ? { code, message, details } : { code, message };

  const payload: ApiErrorResponse = {
    ok: false,
    error: errorDetail,
  };
  return NextResponse.json(payload, { status });
}

export function apiBadRequest(
  message: string,
  details?: unknown,
  code = 'BAD_REQUEST'
): NextResponse<ApiErrorResponse> {
  return apiError(code, message, 400, details);
}

export function apiNotFound(
  message: string,
  details?: unknown,
  code = 'NOT_FOUND'
): NextResponse<ApiErrorResponse> {
  return apiError(code, message, 404, details);
}

export function apiZodError(
  error: ZodError,
  message = '요청 파라미터가 올바르지 않습니다.'
): NextResponse<ApiErrorResponse> {
  return apiError('VALIDATION_ERROR', message, 400, error.flatten());
}
