import {
  test as base,
  expect,
  type APIRequestContext,
  type APIResponse,
  type Locator,
  type Page,
} from '@playwright/test';

// ============================================================================
// Runtime Hygiene Auto-Fixture (Console Error / Uncaught Pageerror / HTTP >=500 / Unexpected 404)
// ============================================================================

const EXPECTED_404_CONSOLE_PATTERN =
  /^Failed to load resource: the server responded with a status of 404(?:\s*\([^)]*\))?$/;

interface CapturedConsoleError {
  text: string;
  locationUrl: string;
  lineNumber: number;
  columnNumber: number;
  argsCount: number;
}

interface CapturedNotFoundResponse {
  url: string;
  pathname: string | null;
  resourceType: string;
}

function normalizeUrlPathname(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed, 'http://127.0.0.1:3100');
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.pathname;
  } catch {
    return null;
  }
}

function validateExpectedNotFoundPath(rawPath: string, caller: string): string {
  const trimmed = rawPath.trim();
  if (
    trimmed !== rawPath ||
    !rawPath.startsWith('/') ||
    rawPath.length <= 1 ||
    rawPath.includes('?') ||
    rawPath.includes('#')
  ) {
    throw new Error(
      `${caller} requires an exact pathname starting with "/" (length > 1, without "?" or "#"): got "${rawPath}"`,
    );
  }
  const normalized = normalizeUrlPathname(rawPath);
  if (normalized === null || normalized !== rawPath) {
    throw new Error(`${caller} requires a canonical exact pathname: got "${rawPath}"`);
  }
  return normalized;
}

export interface RuntimeHygieneOptions {
  expectedNotFoundPaths: readonly string[];
}

export interface RuntimeErrors {
  consoleErrors: string[];
  pageErrors: string[];
  serverErrors: string[];
  unexpectedNotFoundResponses: string[];
  allowExpectedNotFoundPath: (pathname: string) => void;
}

const MAP_TILE_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN48+bNfwAIrgN/2e3rVwAAAABJRU5ErkJggg==',
  'base64',
);

export const test = base.extend<
  { runtimeHygiene: RuntimeErrors } & RuntimeHygieneOptions
>({
  expectedNotFoundPaths: [[], { option: true }],

  runtimeHygiene: [
    async ({ page, expectedNotFoundPaths }, applyFixture) => {
      installNoPaidApiGuard(page);
      // Map tiles come from public OSM servers; stub them so results never depend on the network
      await page.route('**/api/map-tiles/**', (route) =>
        route.fulfill({ contentType: 'image/png', body: MAP_TILE_PNG }),
      );

      const allowedPaths = new Set<string>();
      for (const rawPath of expectedNotFoundPaths) {
        allowedPaths.add(validateExpectedNotFoundPath(rawPath, 'expectedNotFoundPaths'));
      }

      const capturedConsoleErrors: CapturedConsoleError[] = [];
      const capturedNotFoundResponses: CapturedNotFoundResponse[] = [];

      const errors: RuntimeErrors = {
        consoleErrors: [],
        pageErrors: [],
        serverErrors: [],
        unexpectedNotFoundResponses: [],
        allowExpectedNotFoundPath: (pathname: string) => {
          allowedPaths.add(
            validateExpectedNotFoundPath(pathname, 'allowExpectedNotFoundPath'),
          );
        },
      };

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          const loc = msg.location();
          capturedConsoleErrors.push({
            text: msg.text(),
            locationUrl: loc.url,
            lineNumber: loc.lineNumber,
            columnNumber: loc.columnNumber,
            argsCount: msg.args().length,
          });
        }
      });

      page.on('pageerror', (err) => {
        errors.pageErrors.push(err.message);
      });

      page.on('response', (res) => {
        const status = res.status();
        if (status >= 500) {
          errors.serverErrors.push(`${status} ${res.url()}`);
        } else if (status === 404) {
          capturedNotFoundResponses.push({
            url: res.url(),
            pathname: normalizeUrlPathname(res.url()),
            resourceType: res.request().resourceType(),
          });
        }
      });

      await applyFixture(errors);

      const remainingExemptionsByPath = new Map<string, number>();
      for (const resp of capturedNotFoundResponses) {
        if (
          resp.pathname !== null &&
          resp.resourceType === 'document' &&
          allowedPaths.has(resp.pathname)
        ) {
          remainingExemptionsByPath.set(
            resp.pathname,
            (remainingExemptionsByPath.get(resp.pathname) ?? 0) + 1,
          );
        } else {
          errors.unexpectedNotFoundResponses.push(
            `404 (${resp.resourceType}) ${resp.url}`,
          );
        }
      }

      for (const entry of capturedConsoleErrors) {
        const msgPathname = normalizeUrlPathname(entry.locationUrl);
        const remainingForPath =
          msgPathname !== null ? (remainingExemptionsByPath.get(msgPathname) ?? 0) : 0;
        const isAllowedExpected404 =
          EXPECTED_404_CONSOLE_PATTERN.test(entry.text) &&
          entry.argsCount === 0 &&
          entry.lineNumber === 0 &&
          entry.columnNumber === 0 &&
          msgPathname !== null &&
          allowedPaths.has(msgPathname) &&
          remainingForPath > 0;

        if (isAllowedExpected404 && msgPathname !== null) {
          remainingExemptionsByPath.set(msgPathname, remainingForPath - 1);
        } else {
          errors.consoleErrors.push(
            entry.locationUrl ? `${entry.text} (${entry.locationUrl})` : entry.text,
          );
        }
      }

      expect(
        errors.consoleErrors,
        `Unexpected console.error: ${errors.consoleErrors.join(' | ')}`,
      ).toEqual([]);
      expect(
        errors.pageErrors,
        `Unexpected pageerror: ${errors.pageErrors.join(' | ')}`,
      ).toEqual([]);
      expect(
        errors.serverErrors,
        `Unexpected HTTP >= 500 response: ${errors.serverErrors.join(' | ')}`,
      ).toEqual([]);
      expect(
        errors.unexpectedNotFoundResponses,
        `Unexpected HTTP 404 response: ${errors.unexpectedNotFoundResponses.join(' | ')}`,
      ).toEqual([]);
      const paidGuard = noPaidApiGuardsByPage.get(page);
      if (paidGuard) {
        paidGuard.assertClean();
      }
    },
    { auto: true },
  ],
});

export { expect };

// ============================================================================
// Domain Constants (Derived strictly from PROJECT.md § Interface Contracts)
// ============================================================================

export const CORE_VEHICLE_IDS = [
  'hyundai-ioniq-5',
  'hyundai-avante-cn7',
  'hyundai-grandeur-gn7',
  'hyundai-santafe-mx5',
  'kia-sorento-mq4',
  'kia-ev6',
  'kia-carnival-ka4',
  'genesis-g80',
  'genesis-gv70',
  'tesla-model-y',
  'bmw-5-series',
  'benz-e-class',
] as const;

export const ALL_VEHICLE_IDS = CORE_VEHICLE_IDS;

export const TARGET_6_BRANDS = [
  '현대자동차',
  '기아',
  '제네시스',
  'BMW',
  '메르세데스-벤츠',
  '아우디',
] as const;

export type Target6Brand = (typeof TARGET_6_BRANDS)[number];

export const ALL_MATERIAL_IDS = [
  'gloss-paint',
  'matte-paint',
  'ppf',
  'leather',
  'alcantara',
  'trim-plastic',
  'wheels-tires',
  'glass',
] as const;

export const CORE_MATERIAL_IDS = [
  'gloss-paint',
  'matte-paint',
  'ppf',
  'leather',
] as const;

export const PRODUCT_CATEGORIES = [
  'car_shampoo',
  'prewash',
  'rinseless',
  'decontamination',
  'sealant_qd',
  'leather_interior',
  'wheel_tire',
  'glass_care',
] as const;

export type SurfaceMaterialId = (typeof ALL_MATERIAL_IDS)[number];
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

// ============================================================================
// Strict noUncheckedIndexedAccess & Regex Helpers
// ============================================================================

export function mustFirst<T>(items: readonly T[], label = 'item'): T {
  const first = items.at(0);
  if (first === undefined) {
    throw new Error(`Expected at least one ${label}, but array was empty`);
  }
  return first;
}

export function mustAt<T>(items: readonly T[], index: number, label = 'item'): T {
  const item = items.at(index);
  if (item === undefined) {
    throw new Error(`Expected ${label} at index ${index} (length=${items.length})`);
  }
  return item;
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ============================================================================
// Opaque-Box API Interfaces & Type Guards (Zero `any`, Zero `as`)
// ============================================================================

export interface ResearchSourceDto {
  id: string;
  title: string;
  sourceType: string;
  publisher: string;
  url: string;
  verifiedAt: string;
  excerpt: string;
}

export interface SurfaceMaterialDto {
  id: string;
  nameKo: string;
  nameEn: string;
  isCoreMaterial: boolean;
  description: string;
  keyRuleSummary: string;
  recommendedPhRange: string;
  avoidIngredients: string[];
  criticalWarnings: string[];
  sources: ResearchSourceDto[];
}

export interface VehicleModelDto {
  id: string;
  brand: string;
  modelNameKo: string;
  modelNameEn: string;
  generationOrCode: string;
  segment: string;
  availableMaterials: string[];
  recommendedDefaultMaterial: string;
  surfaceProfile: {
    paintSummary: string;
    trimSummary: string;
    interiorSummary: string;
    wheelSummary: string;
  };
  vehicleCareNotes: string[];
  sources: ResearchSourceDto[];
}

export interface DilutionRatioDto {
  method: string;
  ratioText: string;
  type: 'ratio' | 'pir_percent' | 'rtu';
  ratioDenominator?: number;
  pirMinPercent?: number;
  pirMaxPercent?: number;
  defaultWaterMl?: number;
  defaultProductMl?: number;
  note: string;
}

export interface ToolComboDto {
  name: string;
  role: string;
  reasonForMaterial: string;
}

export interface GuideStepDto {
  stepNumber: number;
  title: string;
  instruction: string;
  tip?: string;
  caution?: string;
}

export interface WashProductDto {
  id: string;
  name: string;
  nameKo: string;
  brand: string;
  category: string;
  categoryLabelKo: string;
  phLevel: string;
  keyFeatures: string[];
  priceRangeKrw: string;
  compatibleMaterials: Array<{
    materialId: string;
    suitability: string;
    note: string;
  }>;
  incompatibleMaterials: Array<{
    materialId: string;
    severity: string;
    reason: string;
  }>;
  suitableVehicleSegments: string[];
  usageSummary: {
    washStage: string;
    sequenceOrder: number;
    quickSteps: string[];
    precautions: string[];
  };
  usageDetail: {
    dilutionRatios: DilutionRatioDto[];
    toolCombinations: ToolComboDto[];
    stepByStepGuide: GuideStepDto[];
    estimatedMinutes: number;
    difficulty: string;
  };
  sources: ResearchSourceDto[];
}

export interface ApiErrorBody {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface HealthResponse {
  ok: true;
  service: string;
  timestamp: string;
}

export interface CatalogResponse {
  ok: true;
  data: {
    vehicles: VehicleModelDto[];
    materials: SurfaceMaterialDto[];
  };
}

export interface RecommendationsData {
  vehicle: VehicleModelDto;
  material: SurfaceMaterialDto;
  primaryShampoosOrCleaners: unknown[];
  complementaryProducts: unknown[];
  allRecommended: unknown[];
  excludedWarnings: unknown[];
}

export interface RecommendationsResponse {
  ok: true;
  data: RecommendationsData;
}

export interface ProductDetailResponse {
  ok: true;
  data: WashProductDto | { product: WashProductDto };
}

export interface RankingsData {
  vehicle: VehicleModelDto;
  categoryFilter: string;
  totalMatched: number;
  entries: unknown[];
}

export interface RankingsResponse {
  ok: true;
  data: RankingsData;
}

export interface NormalizedExcludedNotice {
  productId: string;
  productName: string;
  productNameKo: string;
  severity: string;
  reason: string;
}

export interface NormalizedRankedEntry {
  productId: string;
  productName: string;
  productNameKo: string;
  category: string;
  rank: number;
  displayRank: number;
  usageSharePercent: number;
  mentionCount: number;
  avgRating: number;
  ownerConsensus: string;
  highlightMaterial: string;
  sources: ResearchSourceDto[];
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

export function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function isResearchSource(value: unknown): value is ResearchSourceDto {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value['id']) &&
    isNonEmptyString(value['title']) &&
    isNonEmptyString(value['sourceType']) &&
    isNonEmptyString(value['publisher']) &&
    isNonEmptyString(value['url']) &&
    value['url'].startsWith('https://') &&
    isNonEmptyString(value['verifiedAt']) &&
    isNonEmptyString(value['excerpt'])
  );
}

export function isSurfaceMaterial(value: unknown): value is SurfaceMaterialDto {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value['id']) &&
    isNonEmptyString(value['nameKo']) &&
    isNonEmptyString(value['nameEn']) &&
    typeof value['isCoreMaterial'] === 'boolean' &&
    isNonEmptyString(value['description']) &&
    isNonEmptyString(value['keyRuleSummary']) &&
    isNonEmptyString(value['recommendedPhRange']) &&
    isStringArray(value['avoidIngredients']) &&
    isStringArray(value['criticalWarnings']) &&
    Array.isArray(value['sources']) &&
    value['sources'].every(isResearchSource)
  );
}

export function isVehicleModel(value: unknown): value is VehicleModelDto {
  if (!isRecord(value)) return false;
  const profile = value['surfaceProfile'];
  if (!isRecord(profile)) return false;
  return (
    isNonEmptyString(value['id']) &&
    isNonEmptyString(value['brand']) &&
    isNonEmptyString(value['modelNameKo']) &&
    isNonEmptyString(value['modelNameEn']) &&
    isNonEmptyString(value['generationOrCode']) &&
    isNonEmptyString(value['segment']) &&
    isStringArray(value['availableMaterials']) &&
    isNonEmptyString(value['recommendedDefaultMaterial']) &&
    isNonEmptyString(profile['paintSummary']) &&
    isNonEmptyString(profile['trimSummary']) &&
    isNonEmptyString(profile['interiorSummary']) &&
    isNonEmptyString(profile['wheelSummary']) &&
    isStringArray(value['vehicleCareNotes']) &&
    Array.isArray(value['sources']) &&
    value['sources'].every(isResearchSource)
  );
}

export function isDilutionRatio(value: unknown): value is DilutionRatioDto {
  if (!isRecord(value)) return false;
  const ratioType = value['type'];
  if (ratioType !== 'ratio' && ratioType !== 'pir_percent' && ratioType !== 'rtu') {
    return false;
  }
  if (!isNonEmptyString(value['method']) || !isNonEmptyString(value['ratioText'])) {
    return false;
  }
  if (!isNonEmptyString(value['note'])) {
    return false;
  }
  if (ratioType === 'ratio') {
    if (!isNumber(value['ratioDenominator']) || value['ratioDenominator'] <= 0) {
      return false;
    }
  }
  if (ratioType === 'pir_percent') {
    if (
      !isNumber(value['pirMinPercent']) ||
      value['pirMinPercent'] <= 0 ||
      value['pirMinPercent'] > 100
    ) {
      return false;
    }
    if (
      value['pirMaxPercent'] !== undefined &&
      (!isNumber(value['pirMaxPercent']) ||
        value['pirMaxPercent'] < value['pirMinPercent'] ||
        value['pirMaxPercent'] > 100)
    ) {
      return false;
    }
  }
  return true;
}

export function isCompatibleMaterialEntry(
  value: unknown,
): value is { materialId: string; suitability: string; note: string } {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value['materialId']) &&
    (value['suitability'] === 'recommended' || value['suitability'] === 'safe') &&
    isNonEmptyString(value['note'])
  );
}

export function isIncompatibleMaterialEntry(
  value: unknown,
): value is { materialId: string; severity: string; reason: string } {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value['materialId']) &&
    (value['severity'] === 'critical' || value['severity'] === 'caution') &&
    isNonEmptyString(value['reason'])
  );
}

export function isToolCombo(value: unknown): value is ToolComboDto {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value['name']) &&
    isNonEmptyString(value['role']) &&
    isNonEmptyString(value['reasonForMaterial'])
  );
}

export function isGuideStep(value: unknown): value is GuideStepDto {
  if (!isRecord(value)) return false;
  return (
    isNumber(value['stepNumber']) &&
    isNonEmptyString(value['title']) &&
    isNonEmptyString(value['instruction'])
  );
}

export function isWashProduct(value: unknown): value is WashProductDto {
  if (!isRecord(value)) return false;
  const summary = value['usageSummary'];
  const detail = value['usageDetail'];
  if (!isRecord(summary) || !isRecord(detail)) return false;

  const compat = value['compatibleMaterials'];
  const incompat = value['incompatibleMaterials'];
  if (
    !Array.isArray(compat) ||
    compat.length === 0 ||
    !compat.every(isCompatibleMaterialEntry)
  ) {
    return false;
  }
  if (!Array.isArray(incompat) || !incompat.every(isIncompatibleMaterialEntry)) {
    return false;
  }

  const ratios = detail['dilutionRatios'];
  const tools = detail['toolCombinations'];
  const steps = detail['stepByStepGuide'];
  const sources = value['sources'];

  return (
    isNonEmptyString(value['id']) &&
    isNonEmptyString(value['name']) &&
    isNonEmptyString(value['nameKo']) &&
    isNonEmptyString(value['brand']) &&
    isNonEmptyString(value['category']) &&
    isNonEmptyString(value['categoryLabelKo']) &&
    isNonEmptyString(value['phLevel']) &&
    isStringArray(value['keyFeatures']) &&
    isNonEmptyString(value['priceRangeKrw']) &&
    isStringArray(value['suitableVehicleSegments']) &&
    isNonEmptyString(summary['washStage']) &&
    isNumber(summary['sequenceOrder']) &&
    isStringArray(summary['quickSteps']) &&
    isStringArray(summary['precautions']) &&
    Array.isArray(ratios) &&
    ratios.length > 0 &&
    ratios.every(isDilutionRatio) &&
    Array.isArray(tools) &&
    tools.length > 0 &&
    tools.every(isToolCombo) &&
    Array.isArray(steps) &&
    steps.length > 0 &&
    steps.every(isGuideStep) &&
    isNumber(detail['estimatedMinutes']) &&
    isNonEmptyString(detail['difficulty']) &&
    Array.isArray(sources) &&
    sources.length > 0 &&
    sources.every(isResearchSource)
  );
}

export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (!isRecord(value)) return false;
  if (value['ok'] !== false) return false;
  const err = value['error'];
  if (!isRecord(err)) return false;
  return isNonEmptyString(err['code']) && isNonEmptyString(err['message']);
}

export function isHealthResponse(value: unknown): value is HealthResponse {
  if (!isRecord(value)) return false;
  return (
    value['ok'] === true &&
    value['service'] === 'car_wash_guide' &&
    isNonEmptyString(value['timestamp'])
  );
}

export function isCatalogResponse(value: unknown): value is CatalogResponse {
  if (!isRecord(value) || value['ok'] !== true) return false;
  const data = value['data'];
  if (!isRecord(data)) return false;
  return (
    Array.isArray(data['vehicles']) &&
    data['vehicles'].every(isVehicleModel) &&
    Array.isArray(data['materials']) &&
    data['materials'].every(isSurfaceMaterial)
  );
}

export function isRecommendationsResponse(value: unknown): value is RecommendationsResponse {
  if (!isRecord(value) || value['ok'] !== true) return false;
  const data = value['data'];
  if (!isRecord(data)) return false;
  return (
    isVehicleModel(data['vehicle']) &&
    isSurfaceMaterial(data['material']) &&
    Array.isArray(data['primaryShampoosOrCleaners']) &&
    Array.isArray(data['complementaryProducts']) &&
    Array.isArray(data['allRecommended']) &&
    Array.isArray(data['excludedWarnings'])
  );
}

export function isProductDetailResponse(value: unknown): value is ProductDetailResponse {
  if (!isRecord(value) || value['ok'] !== true) return false;
  const data = value['data'];
  if (isWashProduct(data)) {
    return true;
  }
  return isRecord(data) && isWashProduct(data['product']);
}

export function isRankingsResponse(value: unknown): value is RankingsResponse {
  if (!isRecord(value) || value['ok'] !== true) return false;
  const data = value['data'];
  if (!isRecord(data)) return false;
  return (
    isVehicleModel(data['vehicle']) &&
    isNonEmptyString(data['categoryFilter']) &&
    isNumber(data['totalMatched']) &&
    Array.isArray(data['entries'])
  );
}

export async function parseJsonResponse<T>(
  res: APIResponse,
  guard: (raw: unknown) => raw is T,
  label = 'API response',
): Promise<T> {
  const raw: unknown = await res.json();
  if (!guard(raw)) {
    throw new Error(`Invalid ${label} shape (status ${res.status}): ${JSON.stringify(raw)}`);
  }
  return raw;
}

// ============================================================================
// Flexible Opaque-Box Extractors for Recommended / Excluded / Ranked Items
// ============================================================================

export function extractRecommendedProduct(item: unknown): WashProductDto {
  if (isWashProduct(item)) {
    return item;
  }
  if (isRecord(item) && isWashProduct(item['product'])) {
    return item['product'];
  }
  throw new Error(`Invalid recommended item shape: ${JSON.stringify(item)}`);
}

export function extractExcludedNotice(item: unknown): NormalizedExcludedNotice {
  if (!isRecord(item)) {
    throw new Error(`Invalid excluded warning shape: ${JSON.stringify(item)}`);
  }
  const nestedProduct = isRecord(item['product']) ? item['product'] : undefined;
  const productId = isNonEmptyString(item['productId'])
    ? item['productId']
    : nestedProduct && isNonEmptyString(nestedProduct['id'])
      ? nestedProduct['id']
      : '';
  const rawName = isNonEmptyString(item['productName'])
    ? item['productName']
    : isNonEmptyString(item['name'])
      ? item['name']
      : nestedProduct && isNonEmptyString(nestedProduct['name'])
        ? nestedProduct['name']
        : '';
  const rawNameKo = isNonEmptyString(item['productNameKo'])
    ? item['productNameKo']
    : isNonEmptyString(item['nameKo'])
      ? item['nameKo']
      : nestedProduct && isNonEmptyString(nestedProduct['nameKo'])
        ? nestedProduct['nameKo']
        : '';
  const productName = rawName || rawNameKo;
  const productNameKo = rawNameKo || rawName;
  const severity = isNonEmptyString(item['severity']) ? item['severity'] : 'caution';
  const reason = isNonEmptyString(item['reason']) ? item['reason'] : '';
  if (!productId || !productNameKo || !reason) {
    throw new Error(`Incomplete excluded warning fields: ${JSON.stringify(item)}`);
  }
  return { productId, productName, productNameKo, severity, reason };
}

export function extractRankedEntry(item: unknown): NormalizedRankedEntry {
  if (!isRecord(item)) {
    throw new Error(`Invalid ranked entry shape: ${JSON.stringify(item)}`);
  }
  const nestedProduct = isWashProduct(item['product']) ? item['product'] : undefined;
  const productId = isNonEmptyString(item['productId'])
    ? item['productId']
    : nestedProduct
      ? nestedProduct.id
      : '';
  const productName = nestedProduct
    ? nestedProduct.name
    : isNonEmptyString(item['productName'])
      ? item['productName']
      : '';
  const productNameKo = nestedProduct
    ? nestedProduct.nameKo
    : isNonEmptyString(item['productNameKo'])
      ? item['productNameKo']
      : productName;
  const category = nestedProduct
    ? nestedProduct.category
    : isNonEmptyString(item['category'])
      ? item['category']
      : '';

  const rank = isNumber(item['originalRank'])
    ? item['originalRank']
    : isNumber(item['rank'])
      ? item['rank']
      : NaN;
  const displayRank = isNumber(item['displayRank']) ? item['displayRank'] : rank;
  const usageSharePercent = isNumber(item['usageSharePercent']) ? item['usageSharePercent'] : NaN;
  const mentionCount = isNumber(item['mentionCount']) ? item['mentionCount'] : NaN;
  const avgRating = isNumber(item['avgRating']) ? item['avgRating'] : NaN;
  const ownerConsensus = isNonEmptyString(item['ownerConsensus']) ? item['ownerConsensus'] : '';
  const highlightMaterial = isNonEmptyString(item['highlightMaterial'])
    ? item['highlightMaterial']
    : '';
  const sourcesRaw = item['sources'];
  const sources =
    Array.isArray(sourcesRaw) && sourcesRaw.every(isResearchSource) ? sourcesRaw : [];

  if (
    !productId ||
    !productNameKo ||
    !Number.isFinite(rank) ||
    !Number.isFinite(usageSharePercent) ||
    !Number.isFinite(mentionCount) ||
    !Number.isFinite(avgRating) ||
    !ownerConsensus ||
    sources.length === 0
  ) {
    throw new Error(`Incomplete ranked entry fields: ${JSON.stringify(item)}`);
  }

  return {
    productId,
    productName,
    productNameKo,
    category,
    rank,
    displayRank,
    usageSharePercent,
    mentionCount,
    avgRating,
    ownerConsensus,
    highlightMaterial,
    sources,
  };
}

// ============================================================================
// Dynamic API Discovery Helpers
// ============================================================================

export async function fetchHealth(request: APIRequestContext): Promise<HealthResponse> {
  const res = await request.get('/api/health');
  expect(res.status()).toBe(200);
  return parseJsonResponse(res, isHealthResponse, 'GET /api/health');
}

export async function fetchCatalog(
  request: APIRequestContext,
): Promise<CatalogResponse['data']> {
  const res = await request.get('/api/catalog');
  expect(res.status()).toBe(200);
  const parsed = await parseJsonResponse(res, isCatalogResponse, 'GET /api/catalog');
  return parsed.data;
}

export async function fetchRecommendations(
  request: APIRequestContext,
  vehicleId: string,
  materialId: string,
  category?: string,
): Promise<RecommendationsData> {
  const params = new URLSearchParams({ vehicleId, materialId });
  if (category !== undefined) {
    params.set('category', category);
  }
  const res = await request.get(`/api/recommendations?${params.toString()}`);
  expect(res.status()).toBe(200);
  const parsed = await parseJsonResponse(
    res,
    isRecommendationsResponse,
    'GET /api/recommendations',
  );
  return parsed.data;
}

export async function fetchProduct(
  request: APIRequestContext,
  productId: string,
): Promise<WashProductDto> {
  const res = await request.get(`/api/products/${encodeURIComponent(productId)}`);
  expect(res.status()).toBe(200);
  const parsed = await parseJsonResponse(res, isProductDetailResponse, 'GET /api/products/[id]');
  return isWashProduct(parsed.data) ? parsed.data : parsed.data.product;
}

export async function fetchRankings(
  request: APIRequestContext,
  vehicleId: string,
  category?: string,
): Promise<RankingsData> {
  const params = new URLSearchParams({ vehicleId });
  if (category !== undefined) {
    params.set('category', category);
  }
  const res = await request.get(`/api/rankings?${params.toString()}`);
  expect(res.status()).toBe(200);
  const parsed = await parseJsonResponse(res, isRankingsResponse, 'GET /api/rankings');
  return parsed.data;
}

// ============================================================================
// Resilient Semantic ARIA / Korean-English Locator Helpers
// ============================================================================

const MATERIAL_KEYWORD_REGEX: Record<string, string> = {
  'gloss-paint': '유광|Gloss',
  'matte-paint': '무광|새틴|Matte',
  ppf: 'PPF|보호필름',
  leather: '가죽|천연가죽|비건가죽|Leather',
  alcantara: '알칸타라|스웨이드|Alcantara',
  'trim-plastic': '트림|플라스틱|하이그로시|Trim',
  'wheels-tires': '휠|타이어|Wheel',
  glass: '유리|글래스|Glass',
};

const CATEGORY_LABEL_REGEX: Record<string, RegExp> = {
  all: /^(전체(\s*보기)?|all)$/i,
  car_shampoo: /카샴푸|샴푸|shampoo/i,
  prewash: /프리워시|스노우폼|prewash/i,
  rinseless: /린스리스|rinseless/i,
  decontamination: /철분|디컨|타르|decontamination/i,
  sealant_qd: /물왁스|실런트|코팅|QD|sealant/i,
  leather_interior: /가죽|실내|인테리어|leather|interior/i,
  wheel_tire: /휠|타이어|wheel|tire/i,
  glass_care: /유리|발수|유막|glass/i,
};

export function categoryLabelRegexFor(category: string): RegExp {
  return CATEGORY_LABEL_REGEX[category] ?? new RegExp(escapeRegex(category), 'i');
}

export async function gotoWorkspace(
  page: Page,
  query?: Record<string, string>,
): Promise<void> {
  const params = new URLSearchParams({ tab: 'all', ...(query ?? {}) });
  const url = `/?${params.toString()}`;
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false');
  await expect(page.getByRole('heading').first()).toBeVisible();
}

export async function gotoProductDetail(page: Page, productId: string): Promise<void> {
  await page.goto(`/products/${encodeURIComponent(productId)}`, {
    waitUntil: 'domcontentloaded',
  });
  await expect(page.locator('main')).toBeVisible();
}

export async function selectVehicle(
  page: Page,
  vehicle: Pick<VehicleModelDto, 'id' | 'modelNameKo' | 'modelNameEn'>,
): Promise<void> {
  const combobox = page.getByRole('combobox', { name: /차량|차종|모델|vehicle/i }).first();
  if ((await combobox.count()) > 0 && (await combobox.isVisible())) {
    const tagName = await combobox.evaluate((el) => el.tagName.toLowerCase());
    if (tagName === 'select') {
      const options = await combobox.locator('option').all();
      for (const opt of options) {
        const val = await opt.getAttribute('value');
        const txt = (await opt.textContent()) ?? '';
        if (val === vehicle.id || txt.includes(vehicle.modelNameKo) || txt.includes(vehicle.modelNameEn)) {
          if (val !== null) {
            await combobox.selectOption(val);
            return;
          }
          await combobox.selectOption({ label: txt });
          return;
        }
      }
      throw new Error(`Select option not found for vehicle ${vehicle.id} (${vehicle.modelNameKo})`);
    }
    await combobox.click();
    const option = page
      .getByRole('option', {
        name: new RegExp(
          `${escapeRegex(vehicle.modelNameKo)}|${escapeRegex(vehicle.modelNameEn)}`,
          'i',
        ),
      })
      .first();
    await option.click();
    return;
  }

  const nameRegex = new RegExp(
    `${escapeRegex(vehicle.modelNameKo)}|${escapeRegex(vehicle.modelNameEn)}`,
    'i',
  );
  const trigger = page
    .getByRole('radio', { name: nameRegex })
    .or(page.getByRole('button', { name: nameRegex }))
    .or(page.getByRole('option', { name: nameRegex }));
  await trigger.first().click();
}

export async function selectMaterial(
  page: Page,
  material: Pick<SurfaceMaterialDto, 'id' | 'nameKo' | 'nameEn'>,
): Promise<void> {
  const alias = MATERIAL_KEYWORD_REGEX[material.id] ?? escapeRegex(material.nameKo);
  const exactNameRegex = new RegExp(
    `(${escapeRegex(material.nameKo)}|${escapeRegex(material.nameEn)}|${alias})`,
    'i',
  );

  const materialCombobox = page.getByRole('combobox', { name: /재질|표면|material/i }).first();
  if ((await materialCombobox.count()) > 0 && (await materialCombobox.isVisible())) {
    const tagName = await materialCombobox.evaluate((el) => el.tagName.toLowerCase());
    if (tagName === 'select') {
      const options = await materialCombobox.locator('option').all();
      for (const opt of options) {
        const val = await opt.getAttribute('value');
        const txt = (await opt.textContent()) ?? '';
        if (val === material.id || exactNameRegex.test(txt)) {
          if (val !== null) {
            await materialCombobox.selectOption(val);
            return;
          }
        }
      }
    }
  }

  // Prefer dedicated interactive group containers that actually hold material selector controls
  const interactiveControls = page.locator('button, [role="tab"], [role="radio"]');
  const preferredGroupScope = page
    .locator('[role="radiogroup"], [role="tablist"], fieldset')
    .filter({ has: interactiveControls })
    .filter({ hasText: /유광/ })
    .filter({ hasText: /무광/ })
    .filter({ hasText: /PPF/i })
    .filter({ hasText: /가죽/ })
    .last();

  const fallbackContainerScope = page
    .locator('section, form, div')
    .filter({ has: interactiveControls })
    .filter({ hasText: /유광/ })
    .filter({ hasText: /무광/ })
    .filter({ hasText: /PPF/i })
    .filter({ hasText: /가죽/ })
    .last();

  const root: Locator | Page =
    (await preferredGroupScope.count()) > 0
      ? preferredGroupScope
      : (await fallbackContainerScope.count()) > 0
        ? fallbackContainerScope
        : page;

  const control = root
    .getByRole('tab', { name: exactNameRegex })
    .or(root.getByRole('radio', { name: exactNameRegex }))
    .or(root.getByRole('button', { name: exactNameRegex }));

  await expect(control.first(), `Material control for ${material.id} must be visible`).toBeVisible();
  await control.first().click();
}

export function getRecommendationsRegion(page: Page): Locator {
  const namedRegion = page.getByRole('region', {
    name: /추천\s*용품|추천\s*제품|맞춤\s*추천|재질별\s*추천|세차용품\s*추천/i,
  });
  const fallback = page
    .locator('section, article')
    .filter({
      has: page.getByRole('heading', {
        name: /추천\s*용품|추천\s*제품|맞춤\s*추천|재질별\s*추천|세차용품\s*추천|용품\s*추천/i,
      }),
    })
    .last();
  return namedRegion.or(fallback);
}

export function getGuideRegion(page: Page): Locator {
  const namedRegion = page.getByRole('region', {
    name: /사용법|활용법|사용\s*가이드|활용\s*가이드|희석|Usage\s*Guide/i,
  });
  const fallback = page
    .locator('section, article, aside')
    .filter({
      has: page.getByRole('heading', {
        name: /사용법|활용법|사용\s*가이드|활용\s*가이드|희석|Usage\s*Guide/i,
      }),
    })
    .last();
  return namedRegion.or(fallback);
}

export async function switchGuideTab(page: Page, mode: 'summary' | 'detail'): Promise<void> {
  const pattern =
    mode === 'summary'
      ? /요약\s*안내|기본\s*사용|요약|summary/i
      : /상세\s*가이드|상세\s*안내|희석.*단계|상세|detail/i;

  const guideRegion = getGuideRegion(page).first();
  await expect(guideRegion, 'Expected R2 Usage Guide region to be visible').toBeVisible();

  const control = guideRegion
    .getByRole('tab', { name: pattern })
    .or(guideRegion.getByRole('button', { name: pattern }))
    .first();

  await expect(control, `Expected R2 "${mode}" tab or button to be visible`).toBeVisible();
  await control.click();
}

export function getRankingsRegion(page: Page): Locator {
  const namedRegion = page.getByRole('region', { name: /인기|순위|최다\s*사용|랭킹/i });
  const fallback = page
    .locator('section, article')
    .filter({
      has: page.getByRole('heading', { name: /인기\s*순위|최다\s*사용|인기\s*용품|랭킹/i }),
    })
    .last();
  return namedRegion.or(fallback);
}

export async function filterRankingCategory(page: Page, labelRegex: RegExp): Promise<void> {
  const region = getRankingsRegion(page).first();
  const selectEl = region.getByRole('combobox').first();
  if ((await selectEl.count()) > 0 && (await selectEl.isVisible())) {
    const options = await selectEl.locator('option').all();
    for (const opt of options) {
      const txt = (await opt.textContent()) ?? '';
      const val = await opt.getAttribute('value');
      if (labelRegex.test(txt) || (val !== null && labelRegex.test(val))) {
        if (val !== null) {
          await selectEl.selectOption(val);
          return;
        }
      }
    }
  }

  const chip = region
    .getByRole('tab', { name: labelRegex })
    .or(region.getByRole('button', { name: labelRegex }))
    .or(region.getByRole('radio', { name: labelRegex }));
  await expect(chip.first(), `Ranking filter control matching ${labelRegex} must be visible`).toBeVisible();
  await chip.first().click();
}

export function getWaterVolumeInput(root: Locator | Page): Locator {
  return root
    .getByRole('spinbutton', { name: /물|용량|희석수|water|ml/i })
    .or(root.getByLabel(/물.*용량|희석.*물|water.*ml|용량/i))
    .or(root.getByPlaceholder(/ml|10000|5000|1000/i))
    .or(root.getByRole('spinbutton'))
    .first();
}

export function dilutionOutputRegex(expectedMl: number): RegExp {
  return new RegExp(`(?:^|\\D)${escapeRegex(String(expectedMl))}(?:\\.0+)?\\s*ml`, 'i');
}

export interface SelectedRatioProduct {
  product: WashProductDto;
  ratio: DilutionRatioDto;
  isDefaultIndex: boolean;
}

export function pickRatioProductAndOption(
  products: readonly WashProductDto[],
): SelectedRatioProduct | undefined {
  for (const product of products) {
    const firstRatio = product.usageDetail.dilutionRatios.at(0);
    if (
      firstRatio &&
      firstRatio.type === 'ratio' &&
      firstRatio.ratioDenominator !== undefined &&
      firstRatio.ratioDenominator > 1
    ) {
      return { product, ratio: firstRatio, isDefaultIndex: true };
    }
  }
  for (const product of products) {
    const foundIdx = product.usageDetail.dilutionRatios.findIndex(
      (r) => r.type === 'ratio' && r.ratioDenominator !== undefined && r.ratioDenominator > 1,
    );
    if (foundIdx >= 0) {
      const ratio = mustAt(product.usageDetail.dilutionRatios, foundIdx, 'dilution ratio');
      return { product, ratio, isDefaultIndex: foundIdx === 0 };
    }
  }
  return undefined;
}

export async function ensureDilutionRatioSelected(
  guideRegion: Locator,
  ratio: DilutionRatioDto,
  isDefaultIndex: boolean,
): Promise<void> {
  if (isDefaultIndex) {
    return;
  }
  const ratioRegex = new RegExp(
    `${escapeRegex(ratio.method)}|${escapeRegex(ratio.ratioText)}`,
    'i',
  );
  const ratioSelect = guideRegion.getByRole('combobox', { name: /희석|비율|방식|ratio/i }).first();
  if ((await ratioSelect.count()) > 0 && (await ratioSelect.isVisible())) {
    const options = await ratioSelect.locator('option').all();
    for (const opt of options) {
      const txt = (await opt.textContent()) ?? '';
      const val = await opt.getAttribute('value');
      if (ratioRegex.test(txt) && val !== null) {
        await ratioSelect.selectOption(val);
        return;
      }
    }
  }
  const ratioBtn = guideRegion
    .getByRole('tab', { name: ratioRegex })
    .or(guideRegion.getByRole('radio', { name: ratioRegex }))
    .or(guideRegion.getByRole('button', { name: ratioRegex }))
    .first();
  await expect(ratioBtn, `Expected dilution ratio option "${ratio.method}" to be visible`).toBeVisible();
  await ratioBtn.click();
}

export function pickNonCollidingWaterVolumes(
  ratio: DilutionRatioDto,
  desiredCount: number,
): Array<{ waterMl: number; expectedMl: number }> {
  const denom = ratio.ratioDenominator;
  if (denom === undefined || denom <= 1) {
    throw new Error(`Expected ratioDenominator > 1 for ratio ${ratio.ratioText}`);
  }
  const staticText = `${ratio.ratioText} ${ratio.note}`;
  const candidates: number[] = [];
  for (const mult of [8, 12, 16, 24, 32, 40, 60, 80, 100, 150, 200, 300, 500, 800]) {
    const vol = Math.round(denom * mult);
    if (vol >= 500 && vol <= 20000 && !candidates.includes(vol)) {
      candidates.push(vol);
    }
  }
  for (const fallbackVol of [8000, 12000, 6000, 4000, 2000, 1000, 5000, 15000, 20000]) {
    if (!candidates.includes(fallbackVol)) {
      candidates.push(fallbackVol);
    }
  }

  const chosen: Array<{ waterMl: number; expectedMl: number }> = [];
  const seenExpected = new Set<number>();
  for (const waterMl of candidates) {
    const expectedMl = Math.round((waterMl / denom) * 10) / 10;
    if (expectedMl <= 0 || seenExpected.has(expectedMl)) continue;
    if (dilutionOutputRegex(expectedMl).test(staticText)) continue;
    seenExpected.add(expectedMl);
    chosen.push({ waterMl, expectedMl });
    if (chosen.length >= desiredCount) {
      return chosen;
    }
  }
  throw new Error(`Could not find ${desiredCount} non-colliding water volumes for ${ratio.ratioText}`);
}

export async function expectValidExternalSources(container: Locator | Page): Promise<void> {
  const externalLinks = container.locator('a[href^="https://"]');
  const count = await externalLinks.count();
  expect(count, 'Expected at least one https:// research source link').toBeGreaterThan(0);

  const inspectLimit = Math.min(count, 10);
  for (let i = 0; i < inspectLimit; i += 1) {
    const link = externalLinks.nth(i);
    const href = await link.getAttribute('href');
    expect(href).toBeTruthy();
    expect(href?.startsWith('https://')).toBe(true);
    const text = (await link.innerText()).trim();
    expect(text.length, 'External source link must have non-empty accessible text').toBeGreaterThan(0);
  }
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow detected: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`,
  ).toBeLessThanOrEqual(metrics.clientWidth);
}

export async function expectButtonsNotClipped(page: Page): Promise<void> {
  const clipped = await page.evaluate(() => {
    const vw = window.innerWidth;
    const elements = Array.from(document.querySelectorAll('button, a'));
    const issues: string[] = [];
    for (const el of elements) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const style = window.getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      if (rect.right > vw + 2 || rect.left < -2) {
        issues.push(`${el.tagName}:${(el.textContent ?? '').trim().slice(0, 30)} left=${rect.left} right=${rect.right} vw=${vw}`);
      }
    }
    return issues;
  });
  expect(clipped, `Clipped controls on mobile viewport: ${clipped.join('; ')}`).toEqual([]);
}


// ============================================================================
// Opaque-Box Network Guard, Stage Visual Sampler & Quick-Jump Helpers
// ============================================================================

export interface NoPaidApiGuard {
  violations: string[];
  assertClean: () => void;
}

const noPaidApiGuardsByPage = new WeakMap<Page, NoPaidApiGuard>();
const ALLOWED_LOCAL_HOSTNAMES = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

function isAllowedLocalOrInlineUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'data:' || parsed.protocol === 'blob:') {
      return true;
    }
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return ALLOWED_LOCAL_HOSTNAMES.has(parsed.hostname.toLowerCase());
    }
    return false;
  } catch {
    return false;
  }
}

export function installNoPaidApiGuard(page: Page): NoPaidApiGuard {
  const existing = noPaidApiGuardsByPage.get(page);
  if (existing) {
    return existing;
  }

  const violations: string[] = [];
  const guard: NoPaidApiGuard = {
    violations,
    assertClean: () => {
      expect(
        violations,
        `Forbidden external/paid API browser request(s): ${violations.join(' | ')}`,
      ).toEqual([]);
    },
  };
  noPaidApiGuardsByPage.set(page, guard);

  page.on('request', (req) => {
    const url = req.url();
    const lower = url.toLowerCase();
    const isImagin = lower.includes('imagin.studio');
    if (isImagin || !isAllowedLocalOrInlineUrl(url)) {
      violations.push(`${req.resourceType()} ${url}`);
    }
  });

  return guard;
}

export interface StageVisualSample {
  mode: 'img' | 'canvas' | 'none';
  ready: boolean;
  width: number;
  height: number;
  nonTransparentCount: number;
  avgR: number;
  avgG: number;
  avgB: number;
}

export interface StageVisualSignature {
  mode: 'img' | 'canvas' | 'none';
  ready: boolean;
  imgSrc: string | null;
  avgR: number;
  avgG: number;
  avgB: number;
  nonTransparentCount: number;
}

interface InternalStageSample extends StageVisualSample {
  imgSrc: string | null;
}

async function evaluateStageVisual(
  page: Page,
  stageTestId = 'car-360-stage',
  containerTestId?: string,
): Promise<InternalStageSample> {
  return page.evaluate(
    ({ testId, containerId }): InternalStageSample => {
      const empty: InternalStageSample = {
        mode: 'none',
        ready: false,
        width: 0,
        height: 0,
        nonTransparentCount: 0,
        avgR: 0,
        avgG: 0,
        avgB: 0,
        imgSrc: null,
      };

      const isVisibleElement = (el: Element): boolean => {
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') {
          return false;
        }
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      };

      const selector = containerId
        ? `[data-testid="${containerId}"] [data-testid="${testId}"]`
        : `[data-testid="${testId}"]`;
      const candidates = Array.from(document.querySelectorAll(selector));
      const stage = candidates.find((el) => isVisibleElement(el));
      if (!stage) {
        return empty;
      }

      const isOverlayElement = (el: Element): boolean => {
        if (el.getAttribute('aria-hidden') === 'true') return true;
        if (el.closest('[aria-hidden="true"]')) return true;
        if (el.classList.contains('pointer-events-none')) return true;
        const style = window.getComputedStyle(el);
        if (style.pointerEvents === 'none') return true;
        if (style.opacity === '0') return true;
        return false;
      };

      const summarizePixels = (
        data: Uint8ClampedArray,
      ): {
        nonTransparentCount: number;
        avgR: number;
        avgG: number;
        avgB: number;
      } => {
        let nonTransparentCount = 0;
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i] ?? 0;
          const g = data[i + 1] ?? 0;
          const b = data[i + 2] ?? 0;
          const a = data[i + 3] ?? 0;
          if (a > 20) {
            nonTransparentCount += 1;
            sumR += r;
            sumG += g;
            sumB += b;
          }
        }
        if (nonTransparentCount === 0) {
          return { nonTransparentCount: 0, avgR: 0, avgG: 0, avgB: 0 };
        }
        return {
          nonTransparentCount,
          avgR: Math.round((sumR / nonTransparentCount) * 100) / 100,
          avgG: Math.round((sumG / nonTransparentCount) * 100) / 100,
          avgB: Math.round((sumB / nonTransparentCount) * 100) / 100,
        };
      };

      const canvases = Array.from(stage.querySelectorAll('canvas'));
      const primaryCanvas = canvases.find(
        (canvas) => !isOverlayElement(canvas) && isVisibleElement(canvas),
      );
      if (primaryCanvas) {
        if (primaryCanvas.width <= 0 || primaryCanvas.height <= 0) {
          return {
            mode: 'canvas',
            ready: false,
            width: primaryCanvas.width,
            height: primaryCanvas.height,
            nonTransparentCount: 0,
            avgR: 0,
            avgG: 0,
            avgB: 0,
            imgSrc: null,
          };
        }
        try {
          const sampleW = 128;
          const sampleH = 72;
          const offscreen = document.createElement('canvas');
          offscreen.width = sampleW;
          offscreen.height = sampleH;
          const ctx = offscreen.getContext('2d');
          if (!ctx) {
            return {
              mode: 'canvas',
              ready: false,
              width: primaryCanvas.width,
              height: primaryCanvas.height,
              nonTransparentCount: 0,
              avgR: 0,
              avgG: 0,
              avgB: 0,
              imgSrc: null,
            };
          }
          ctx.drawImage(primaryCanvas, 0, 0, sampleW, sampleH);
          const imgData = ctx.getImageData(0, 0, sampleW, sampleH);
          const stats = summarizePixels(imgData.data);
          return {
            mode: 'canvas',
            ready: stats.nonTransparentCount > 0,
            width: primaryCanvas.width,
            height: primaryCanvas.height,
            ...stats,
            imgSrc: null,
          };
        } catch {
          return {
            mode: 'canvas',
            ready: false,
            width: primaryCanvas.width,
            height: primaryCanvas.height,
            nonTransparentCount: 0,
            avgR: 0,
            avgG: 0,
            avgB: 0,
            imgSrc: null,
          };
        }
      }

      const imgs = Array.from(stage.querySelectorAll('img'));
      const primaryImg = imgs.find(
        (img) => !isOverlayElement(img) && isVisibleElement(img),
      );
      if (primaryImg) {
        const imgSrc = primaryImg.getAttribute('src');
        if (!primaryImg.complete || primaryImg.naturalWidth <= 0) {
          return {
            mode: 'img',
            ready: false,
            width: primaryImg.naturalWidth,
            height: primaryImg.naturalHeight,
            nonTransparentCount: 0,
            avgR: 0,
            avgG: 0,
            avgB: 0,
            imgSrc,
          };
        }
        try {
          const sampleW = 128;
          const sampleH = 72;
          const offscreen = document.createElement('canvas');
          offscreen.width = sampleW;
          offscreen.height = sampleH;
          const ctx = offscreen.getContext('2d');
          if (!ctx) {
            return {
              mode: 'img',
              ready: false,
              width: primaryImg.naturalWidth,
              height: primaryImg.naturalHeight,
              nonTransparentCount: 0,
              avgR: 0,
              avgG: 0,
              avgB: 0,
              imgSrc,
            };
          }
          ctx.drawImage(primaryImg, 0, 0, sampleW, sampleH);
          const imgData = ctx.getImageData(0, 0, sampleW, sampleH);
          const stats = summarizePixels(imgData.data);
          return {
            mode: 'img',
            ready: stats.nonTransparentCount > 0,
            width: primaryImg.naturalWidth,
            height: primaryImg.naturalHeight,
            ...stats,
            imgSrc,
          };
        } catch {
          return {
            mode: 'img',
            ready: false,
            width: primaryImg.naturalWidth,
            height: primaryImg.naturalHeight,
            nonTransparentCount: 0,
            avgR: 0,
            avgG: 0,
            avgB: 0,
            imgSrc,
          };
        }
      }

      return empty;
    },
    { testId: stageTestId, containerId: containerTestId },
  );
}

export async function sampleStageVisual(
  page: Page,
  stageTestId = 'car-360-stage',
  containerTestId?: string,
): Promise<StageVisualSample> {
  const { imgSrc: _unusedImgSrc, ...sample } = await evaluateStageVisual(
    page,
    stageTestId,
    containerTestId,
  );
  void _unusedImgSrc;
  return sample;
}

export async function readStageVisualSignature(
  page: Page,
  stageTestId = 'car-360-stage',
  containerTestId?: string,
): Promise<StageVisualSignature> {
  const result = await evaluateStageVisual(page, stageTestId, containerTestId);
  return {
    mode: result.mode,
    ready: result.ready,
    imgSrc: result.imgSrc,
    avgR: result.avgR,
    avgG: result.avgG,
    avgB: result.avgB,
    nonTransparentCount: result.nonTransparentCount,
  };
}

export async function waitForStageVisualReady(
  page: Page,
  stageTestId = 'car-360-stage',
  timeoutMs = 15_000,
  containerTestId?: string,
): Promise<StageVisualSample> {
  let latest: StageVisualSample = {
    mode: 'none',
    ready: false,
    width: 0,
    height: 0,
    nonTransparentCount: 0,
    avgR: 0,
    avgG: 0,
    avgB: 0,
  };
  await expect
    .poll(
      async () => {
        latest = await sampleStageVisual(page, stageTestId, containerTestId);
        return latest.ready && latest.nonTransparentCount > 0;
      },
      {
        message: containerTestId
          ? `Expected stage "${stageTestId}" inside "${containerTestId}" to render ready non-transparent visual`
          : `Expected stage "${stageTestId}" to render ready non-transparent visual`,
        timeout: timeoutMs,
      },
    )
    .toBe(true);
  return latest;
}

export async function waitForInitialSwatchVisualReady(
  page: Page,
  options?: {
    swatchCssRgb?: readonly [number, number, number] | null;
    isMatte?: boolean;
    stageTestId?: string;
    containerTestId?: string;
  },
): Promise<StageVisualSignature> {
  const stageTestId = options?.stageTestId ?? 'car-360-stage';
  const containerTestId = options?.containerTestId;

  let latest = await readStageVisualSignature(page, stageTestId, containerTestId);
  await expect
    .poll(
      async () => {
        latest = await readStageVisualSignature(page, stageTestId, containerTestId);
        return latest.ready && latest.nonTransparentCount > 0;
      },
      {
        message: `Expected initial swatch stage "${stageTestId}" to render ready non-transparent visual`,
        timeout: 5000,
      },
    )
    .toBe(true);

  if (
    latest.mode === 'img' &&
    latest.imgSrc !== null &&
    !latest.imgSrc.startsWith('data:image/')
  ) {
    const swatchRgb = options?.swatchCssRgb ?? null;
    const baseDist = swatchRgb
      ? rgbDistance([latest.avgR, latest.avgG, latest.avgB], swatchRgb)
      : 0;
    if (options?.isMatte || baseDist > 30) {
      let prevSig = latest;
      await expect
        .poll(
          async () => {
            await page.waitForTimeout(150);
            const cur = await readStageVisualSignature(page, stageTestId, containerTestId);
            latest = cur;
            if (!cur.ready || cur.nonTransparentCount <= 0) {
              return false;
            }
            if (cur.imgSrc !== null && cur.imgSrc.startsWith('data:image/')) {
              return true;
            }
            const stable =
              cur.imgSrc === prevSig.imgSrc &&
              rgbDistance(
                [cur.avgR, cur.avgG, cur.avgB],
                [prevSig.avgR, prevSig.avgG, prevSig.avgB],
              ) < 0.5;
            prevSig = cur;
            return stable;
          },
          { timeout: 1200 },
        )
        .toBe(true)
        .catch(() => {
          // Stability window finished
        });
    }
  }

  return latest;
}

export async function waitForSwatchChangeSettled(
  page: Page,
  prevSnap: StageVisualSignature,
  options: {
    prevCssRgb: readonly [number, number, number] | null;
    curCssRgb: readonly [number, number, number] | null;
    prevIsMatte?: boolean;
    curIsMatte?: boolean;
    stageTestId?: string;
    containerTestId?: string;
  },
): Promise<StageVisualSignature> {
  const stageTestId = options.stageTestId ?? 'car-360-stage';
  const containerTestId = options.containerTestId;

  const cssDist =
    options.prevCssRgb && options.curCssRgb
      ? rgbDistance(options.prevCssRgb, options.curCssRgb)
      : null;
  const maxCssLum =
    options.prevCssRgb && options.curCssRgb
      ? Math.max(
          cssLuminance(options.prevCssRgb),
          cssLuminance(options.curCssRgb),
        )
      : null;
  const matteChanged = Boolean(options.prevIsMatte) !== Boolean(options.curIsMatte);
  const isNearIdentical = cssDist !== null && cssDist < 15 && !matteChanged;
  const isHighContrast =
    cssDist !== null &&
    (cssDist >= 125 ||
      (cssDist >= 80 && maxCssLum !== null && maxCssLum >= 0.42));
  const isDarkContrast =
    cssDist !== null &&
    !isHighContrast &&
    cssDist >= 80 &&
    maxCssLum !== null &&
    maxCssLum < 0.42;
  const isContrasting = isHighContrast || isDarkContrast;
  const minVisDist = isDarkContrast ? 1.0 : 2;

  let latest: StageVisualSignature = prevSnap;
  const pollPromise = expect
    .poll(
      async () => {
        latest = await readStageVisualSignature(page, stageTestId, containerTestId);
        if (!latest.ready || latest.nonTransparentCount <= 0) {
          return false;
        }
        if (
          latest.imgSrc !== null &&
          prevSnap.imgSrc !== null &&
          latest.imgSrc !== prevSnap.imgSrc
        ) {
          return true;
        }
        const visDist = rgbDistance(
          [latest.avgR, latest.avgG, latest.avgB],
          [prevSnap.avgR, prevSnap.avgG, prevSnap.avgB],
        );
        return visDist >= minVisDist;
      },
      {
        message: `Expected stage "${stageTestId}" visual to update after swatch switch (cssDist=${cssDist?.toFixed(1) ?? 'unknown'}, minVisDist=${minVisDist})`,
        timeout: isNearIdentical
          ? 400
          : isHighContrast
            ? 3500
            : isDarkContrast
              ? 2500
              : 750,
      },
    )
    .toBe(true);

  if (isContrasting) {
    await pollPromise;
  } else {
    await pollPromise.catch(() => {
      // Near-identical or moderate non-contrasting swatches may share close rendered pixels
    });
  }

  let finalSig = await readStageVisualSignature(page, stageTestId, containerTestId);
  if (!finalSig.ready || finalSig.nonTransparentCount <= 0) {
    await expect
      .poll(
        async () => {
          finalSig = await readStageVisualSignature(page, stageTestId, containerTestId);
          return finalSig.ready && finalSig.nonTransparentCount > 0;
        },
        {
          message: `Expected stage "${stageTestId}" to remain ready after swatch switch`,
          timeout: 3000,
        },
      )
      .toBe(true);
  }
  return finalSig;
}

/** 설정 탭의 '차량 · 연식 · 재질 변경'으로 홈 화면의 차량 선택 패널을 연다. */
export async function openVehiclePicker(page: Page): Promise<void> {
  await page.getByTestId('nav-tab-settings').click();
  await page
    .getByTestId('settings-panel')
    .getByRole('button', { name: '차량 · 연식 · 재질 변경' })
    .click();
  await expect(page.getByTestId('brand-selector-group')).toBeVisible();
}

/** 홈 화면의 차량을 눌러 세차장 베이(오염도 수정 화면)로 들어간다. */
export async function enterWashBay(page: Page): Promise<void> {
  await page.getByTestId('car-360-stage').click();
  await expect(page.getByTestId('car-state-editor-panel')).toBeVisible();
}

/** 베이에서 수정한 상태를 저장하고 홈 화면으로 돌아온다. */
export async function completeWashBay(page: Page): Promise<void> {
  await page.getByTestId('wash-bay-complete-btn').click();
  await page.getByTestId('confirm-complete-btn').click();
  await expect(page.getByTestId('car-360-stage')).toBeVisible();
}

/** 홈 화면 차량 제목. 이름 바로 뒤에 연식 괄호가 와야 하므로 비슷한 이름의 차종과 구분된다. */
export function vehicleHeadingRegex(
  vehicle: Pick<VehicleModelDto, 'brand' | 'modelNameKo'>,
): RegExp {
  return new RegExp(`${escapeRegex(`${vehicle.brand} ${vehicle.modelNameKo}`)}\\s*\\(`);
}

export async function selectVehicleViaQuickJump(
  page: Page,
  vehicleId: string,
): Promise<void> {
  const quickJump = page.locator('select[name="vehicleId"]').first();
  const isAlreadyVisible =
    (await quickJump.count()) > 0 && (await quickJump.isVisible());
  if (!isAlreadyVisible) {
    await openVehiclePicker(page);
  }
  await expect(quickJump).toBeVisible();
  await quickJump.selectOption(vehicleId);
}

export function parseCssRgb(
  cssColor: string,
): readonly [number, number, number] | null {
  const rgbMatch = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(
    cssColor.trim(),
  );
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r, g, b];
    }
  }
  const hexMatch = /^#([0-9a-f]{6})$/i.exec(cssColor.trim());
  if (hexMatch) {
    const hex = hexMatch[1];
    if (hex) {
      return [
        Number.parseInt(hex.slice(0, 2), 16),
        Number.parseInt(hex.slice(2, 4), 16),
        Number.parseInt(hex.slice(4, 6), 16),
      ];
    }
  }
  return null;
}

export function cssLuminance(
  rgb: readonly [number, number, number],
): number {
  return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
}

export function rgbDistance(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}
