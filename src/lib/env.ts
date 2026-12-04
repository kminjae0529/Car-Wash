import { z } from 'zod';

const NodeEnvFieldSchema = z.enum(['development', 'test', 'production']).default('development');
const PortFieldSchema = z.coerce.number().int().min(1).max(65535).default(3000);
const AppNameFieldSchema = z.string().trim().min(1).default('카워시 가이드');
const AppUrlFieldSchema = z
  .string()
  .trim()
  .url()
  .regex(/^https?:\/\//i, 'NEXT_PUBLIC_APP_URL must use http or https protocol')
  .default('http://localhost:3000');

const KakaoKeyFieldSchema = z.string().trim().min(1).optional();
const ImaginKeyFieldSchema = z.string().trim().min(1).optional();

export const EnvSchema = z.object({
  NODE_ENV: NodeEnvFieldSchema,
  PORT: PortFieldSchema,
  NEXT_PUBLIC_APP_NAME: AppNameFieldSchema,
  NEXT_PUBLIC_APP_URL: AppUrlFieldSchema,
  KAKAO_REST_API_KEY: KakaoKeyFieldSchema,
  NEXT_PUBLIC_IMAGIN_CUSTOMER_KEY: ImaginKeyFieldSchema,
});

export type AppEnv = z.infer<typeof EnvSchema>;

const DEFAULT_ENV: AppEnv = {
  NODE_ENV: 'development',
  PORT: 3000,
  NEXT_PUBLIC_APP_NAME: '카워시 가이드',
  NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
  KAKAO_REST_API_KEY: undefined,
  NEXT_PUBLIC_IMAGIN_CUSTOMER_KEY: undefined,
};

export interface RawEnvInput {
  NODE_ENV?: string | undefined;
  PORT?: string | undefined;
  NEXT_PUBLIC_APP_NAME?: string | undefined;
  NEXT_PUBLIC_APP_URL?: string | undefined;
  KAKAO_REST_API_KEY?: string | undefined;
  NEXT_PUBLIC_IMAGIN_CUSTOMER_KEY?: string | undefined;
}

export function emptyToUndefined(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

function parseField<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  rawValue: string | undefined,
  fallback: z.infer<TSchema>
): z.infer<TSchema> {
  const normalized = emptyToUndefined(rawValue);
  const parsed = schema.safeParse(normalized);
  return parsed.success ? parsed.data : fallback;
}

export function parseEnv(raw: RawEnvInput): AppEnv {
  return {
    NODE_ENV: parseField(NodeEnvFieldSchema, raw.NODE_ENV, DEFAULT_ENV.NODE_ENV),
    PORT: parseField(PortFieldSchema, raw.PORT, DEFAULT_ENV.PORT),
    NEXT_PUBLIC_APP_NAME: parseField(
      AppNameFieldSchema,
      raw.NEXT_PUBLIC_APP_NAME,
      DEFAULT_ENV.NEXT_PUBLIC_APP_NAME
    ),
    NEXT_PUBLIC_APP_URL: parseField(
      AppUrlFieldSchema,
      raw.NEXT_PUBLIC_APP_URL,
      DEFAULT_ENV.NEXT_PUBLIC_APP_URL
    ),
    KAKAO_REST_API_KEY: parseField(
      KakaoKeyFieldSchema,
      raw.KAKAO_REST_API_KEY,
      DEFAULT_ENV.KAKAO_REST_API_KEY
    ),
    NEXT_PUBLIC_IMAGIN_CUSTOMER_KEY: parseField(
      ImaginKeyFieldSchema,
      raw.NEXT_PUBLIC_IMAGIN_CUSTOMER_KEY,
      DEFAULT_ENV.NEXT_PUBLIC_IMAGIN_CUSTOMER_KEY
    ),
  };
}

export function getEnv(): AppEnv {
  return parseEnv({
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT,
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    KAKAO_REST_API_KEY: process.env.KAKAO_REST_API_KEY,
    NEXT_PUBLIC_IMAGIN_CUSTOMER_KEY: process.env.NEXT_PUBLIC_IMAGIN_CUSTOMER_KEY,
  });
}
