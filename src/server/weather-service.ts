export type DustRiskLevel = 'low' | 'moderate' | 'high';
export type CoatingWorkStatus =
  | 'optimal'
  | 'caution_humidity'
  | 'caution_wind'
  | 'caution_temp';
export type DrivingAlertTag =
  | 'black_ice'
  | 'heavy_rain'
  | 'strong_wind'
  | 'high_dust';

export interface DailyWeatherSummary {
  dateLabel: string;
  weatherCode: number;
  conditionKo: string;
  rainProb: number;
  tempMax: number;
  tempMin: number;
}

export interface WashWeatherIndexResult {
  score: number;
  verdict: 'recommended' | 'moderate' | 'not_recommended';
  verdictLabel: string;
  headline: string;
  currentTemp: number;
  humidity: number;
  windKmh: number;
  pm10: number | null;
  pm25: number | null;
  dustLevel: DustRiskLevel;
  dustLabel: string;
  coatingWorkStatus: CoatingWorkStatus;
  coatingWorkLabel: string;
  cleanStreakDays: number;
  drivingAlerts: DrivingAlertTag[];
  days: DailyWeatherSummary[];
  source: 'open_meteo_live' | 'fallback';
}

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
const OPEN_METEO_AQ_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

function describeWmoCode(code: number): string {
  if (code === 0) return '맑음';
  if (code <= 3) return '구름 조금';
  if (code <= 48) return '안개/흐림';
  if (code <= 57) return '이슬비';
  if (code <= 67) return '비';
  if (code <= 77) return '눈';
  if (code <= 82) return '소나기';
  if (code <= 86) return '눈보라';
  return '뇌우/강수';
}

export interface WashWeatherScoreOptions {
  humidity?: number;
  windKmh?: number;
  pm10?: number | null;
  pm25?: number | null;
}

export function evaluatePaintWorkEnvironment(input: {
  currentTemp: number;
  humidity: number;
  windKmh: number;
  pm10: number | null;
  pm25: number | null;
  days: readonly DailyWeatherSummary[];
}): Pick<
  WashWeatherIndexResult,
  | 'dustLevel'
  | 'dustLabel'
  | 'coatingWorkStatus'
  | 'coatingWorkLabel'
  | 'cleanStreakDays'
  | 'drivingAlerts'
> {
  const pm10Val = input.pm10 ?? 25;
  const pm25Val = input.pm25 ?? 12;

  let dustLevel: DustRiskLevel = 'low';
  let dustLabel = '미세먼지 낮음 · 도장 청결 유지 유리';
  if (pm10Val >= 81 || pm25Val >= 36) {
    dustLevel = 'high';
    dustLabel = '미세먼지 나쁨 · 프리워시 필수';
  } else if (pm10Val >= 31 || pm25Val >= 16) {
    dustLevel = 'moderate';
    dustLabel = '미세먼지 보통 · 가벼운 헹굼 권장';
  }

  let coatingWorkStatus: CoatingWorkStatus = 'optimal';
  let coatingWorkLabel = '코팅·실런트 경화 쾌적';
  if (input.currentTemp < 2 || input.currentTemp > 33) {
    coatingWorkStatus = 'caution_temp';
    coatingWorkLabel =
      input.currentTemp < 2
        ? '저온 결빙 주의 · 실내 베이 권장'
        : '고온 도장 주의 · 그늘 작업 필수';
  } else if (input.windKmh >= 25) {
    coatingWorkStatus = 'caution_wind';
    coatingWorkLabel = `강풍(${input.windKmh}km/h) · 약재·거품 날림 주의`;
  } else if (input.humidity >= 80) {
    coatingWorkStatus = 'caution_humidity';
    coatingWorkLabel = `고습도(${input.humidity}%) · 코팅 경화 지연 주의`;
  }

  let cleanStreakDays = 0;
  for (const day of input.days) {
    if (day.rainProb < 45) {
      cleanStreakDays += 1;
    } else {
      break;
    }
  }

  const drivingAlerts: DrivingAlertTag[] = [];
  if (input.currentTemp <= 0) drivingAlerts.push('black_ice');
  if ((input.days[0]?.rainProb ?? 0) >= 65) drivingAlerts.push('heavy_rain');
  if (input.windKmh >= 30) drivingAlerts.push('strong_wind');
  if (dustLevel === 'high') drivingAlerts.push('high_dust');

  return {
    dustLevel,
    dustLabel,
    coatingWorkStatus,
    coatingWorkLabel,
    cleanStreakDays,
    drivingAlerts,
  };
}

export function computeWashWeatherScore(
  days: readonly DailyWeatherSummary[],
  currentTemp: number,
  options?: WashWeatherScoreOptions,
): Pick<WashWeatherIndexResult, 'score' | 'verdict' | 'verdictLabel' | 'headline'> {
  const todayRain = days[0]?.rainProb ?? 10;
  const tomorrowRain = days[1]?.rainProb ?? 10;
  const dayAfterRain = days[2]?.rainProb ?? 10;
  const humidity = options?.humidity ?? 48;
  const windKmh = options?.windKmh ?? 9;
  const pm10 = options?.pm10 ?? null;
  const pm25 = options?.pm25 ?? null;

  let score = 95;
  score -= Math.round(todayRain * 0.75);
  score -= Math.round(tomorrowRain * 0.55);
  score -= Math.round(dayAfterRain * 0.2);
  if (currentTemp < 0) score -= 25;
  else if (currentTemp > 33) score -= 15;
  if (windKmh >= 25) score -= 10;
  if (humidity >= 80) score -= 8;
  if ((pm10 !== null && pm10 >= 81) || (pm25 !== null && pm25 >= 36)) {
    score -= 12;
  }
  score = Math.max(10, Math.min(100, score));

  if (todayRain >= 50) {
    return {
      score: Math.min(score, 30),
      verdict: 'not_recommended',
      verdictLabel: '오늘 세차 비추천',
      headline: `오늘 강수확률이 ${todayRain}%로 높아요. 외부 본세차 대신 실내 케어나 유리 발수 점검만 추천해요.`,
    };
  }
  if (tomorrowRain >= 55) {
    return {
      score: Math.min(score, 35),
      verdict: 'not_recommended',
      verdictLabel: '세차 비추천 (내일 비 예보)',
      headline: `내일 비 예보(강수확률 ${tomorrowRain}%)가 있어요! 오늘 풀 세차는 아까우니 벌레·새똥만 부분 제거하세요.`,
    };
  }
  if (currentTemp < 0) {
    return {
      score: Math.min(score, 45),
      verdict: 'moderate',
      verdictLabel: '영하권 결빙 주의',
      headline: `현재 ${currentTemp}°C 영하권이에요. 야외 셀프세차 시 도어 고무 결빙에 주의하고 실내 베이 세차장을 권장해요.`,
    };
  }
  if ((pm10 !== null && pm10 >= 81) || (pm25 !== null && pm25 >= 36)) {
    return {
      score: Math.min(score, 65),
      verdict: 'moderate',
      verdictLabel: '미세먼지 주의 · 프리워시 권장',
      headline: `대기 중 미세먼지 농도가 높아요(PM10 ${pm10 ?? '-'} / PM2.5 ${pm25 ?? '-'}). 마른 걸레질은 피하고 고압수 프리워시 중심으로 관리하세요.`,
    };
  }
  if (score >= 75) {
    return {
      score,
      verdict: 'recommended',
      verdictLabel: '오늘 세차 강력 추천',
      headline: `모레까지 맑고 강수확률이 낮아요(${Math.max(todayRain, tomorrowRain)}%). 오늘 풀 디테일링 세차하기 딱 좋은 날이에요!`,
    };
  }
  return {
    score,
    verdict: 'moderate',
    verdictLabel: '세차 무난',
    headline: `오늘은 세차하기 괜찮지만 모레 강수 가능성(${dayAfterRain}%)이나 바람·습도를 고려해 빠른 프리워시 + 미트질 위주로 추천해요.`,
  };
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    precipitation_probability_max?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
  };
}

interface OpenMeteoAirQualityResponse {
  current?: {
    pm10?: number;
    pm2_5?: number;
  };
}

export async function getWashWeatherIndex(
  lat: number,
  lng: number,
): Promise<WashWeatherIndexResult> {
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lng.toFixed(4),
    current: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m',
    daily:
      'weather_code,precipitation_probability_max,temperature_2m_max,temperature_2m_min',
    timezone: 'Asia/Seoul',
    forecast_days: '3',
  });

  const aqParams = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lng.toFixed(4),
    current: 'pm10,pm2_5',
    timezone: 'Asia/Seoul',
  });

  try {
    const [res, aqRes] = await Promise.all([
      fetch(`${OPEN_METEO_URL}?${params.toString()}`, {
        signal: AbortSignal.timeout(4000),
        cache: 'no-store',
      }),
      fetch(`${OPEN_METEO_AQ_URL}?${aqParams.toString()}`, {
        signal: AbortSignal.timeout(3500),
        cache: 'no-store',
      }).catch(() => null),
    ]);

    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }
    const data = (await res.json()) as OpenMeteoResponse;
    let pm10: number | null = null;
    let pm25: number | null = null;
    if (aqRes && aqRes.ok) {
      try {
        const aqData = (await aqRes.json()) as OpenMeteoAirQualityResponse;
        if (typeof aqData.current?.pm10 === 'number') {
          pm10 = Math.round(aqData.current.pm10);
        }
        if (typeof aqData.current?.pm2_5 === 'number') {
          pm25 = Math.round(aqData.current.pm2_5);
        }
      } catch {
        // Non-blocking AQ parse failure
      }
    }

    const currentTemp = Math.round(data.current?.temperature_2m ?? 18);
    const humidity = Math.round(data.current?.relative_humidity_2m ?? 48);
    const windKmh = Math.round(data.current?.wind_speed_10m ?? 9);

    const labels = ['오늘', '내일', '모레'] as const;
    const days: DailyWeatherSummary[] = labels.map((dateLabel, idx) => {
      const code = data.daily?.weather_code?.[idx] ?? 1;
      const rainProb = Math.round(
        data.daily?.precipitation_probability_max?.[idx] ?? 10,
      );
      const tempMax = Math.round(data.daily?.temperature_2m_max?.[idx] ?? currentTemp + 3);
      const tempMin = Math.round(data.daily?.temperature_2m_min?.[idx] ?? currentTemp - 4);
      return {
        dateLabel,
        weatherCode: code,
        conditionKo: describeWmoCode(code),
        rainProb,
        tempMax,
        tempMin,
      };
    });

    const summary = computeWashWeatherScore(days, currentTemp, {
      humidity,
      windKmh,
      pm10,
      pm25,
    });
    const env = evaluatePaintWorkEnvironment({
      currentTemp,
      humidity,
      windKmh,
      pm10,
      pm25,
      days,
    });
    return {
      ...summary,
      ...env,
      currentTemp,
      humidity,
      windKmh,
      pm10,
      pm25,
      days,
      source: 'open_meteo_live',
    };
  } catch {
    const fallbackDays: DailyWeatherSummary[] = [
      { dateLabel: '오늘', weatherCode: 1, conditionKo: '맑음', rainProb: 10, tempMax: 16, tempMin: 7 },
      { dateLabel: '내일', weatherCode: 2, conditionKo: '구름 조금', rainProb: 20, tempMax: 15, tempMin: 6 },
      { dateLabel: '모레', weatherCode: 1, conditionKo: '맑음', rainProb: 15, tempMax: 17, tempMin: 8 },
    ];
    const summary = computeWashWeatherScore(fallbackDays, 14, {
      humidity: 45,
      windKmh: 8,
      pm10: 24,
      pm25: 11,
    });
    const env = evaluatePaintWorkEnvironment({
      currentTemp: 14,
      humidity: 45,
      windKmh: 8,
      pm10: 24,
      pm25: 11,
      days: fallbackDays,
    });
    return {
      ...summary,
      ...env,
      currentTemp: 14,
      humidity: 45,
      windKmh: 8,
      pm10: 24,
      pm25: 11,
      days: fallbackDays,
      source: 'fallback',
    };
  }
}
