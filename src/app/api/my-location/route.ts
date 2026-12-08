import { apiSuccess } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

interface IpWhoIsResponse {
  success?: boolean;
  latitude?: number;
  longitude?: number;
  city?: string;
  region?: string;
}

interface IpApiCoResponse {
  latitude?: number;
  longitude?: number;
  city?: string;
  region?: string;
}

export async function GET() {
  // 1) Try ipwho.is (free, no key)
  try {
    const res = await fetch('https://ipwho.is/?lang=ko', {
      signal: AbortSignal.timeout(3000),
      cache: 'no-store',
    });
    if (res.ok) {
      const data = (await res.json()) as IpWhoIsResponse;
      if (
        data.success !== false &&
        typeof data.latitude === 'number' &&
        typeof data.longitude === 'number' &&
        Number.isFinite(data.latitude) &&
        Number.isFinite(data.longitude)
      ) {
        const label = [data.region, data.city]
          .filter((v): v is string => Boolean(v && v.trim()))
          .join(' ')
          .trim();
        return apiSuccess({
          lat: Math.round(data.latitude * 100000) / 100000,
          lng: Math.round(data.longitude * 100000) / 100000,
          label: label || '네트워크 추정 위치',
          source: 'ip_network',
        });
      }
    }
  } catch {
    // Fallback to next provider
  }

  // 2) Try ipapi.co (free, no key)
  try {
    const res = await fetch('https://ipapi.co/json/', {
      signal: AbortSignal.timeout(3000),
      cache: 'no-store',
    });
    if (res.ok) {
      const data = (await res.json()) as IpApiCoResponse;
      if (
        typeof data.latitude === 'number' &&
        typeof data.longitude === 'number' &&
        Number.isFinite(data.latitude) &&
        Number.isFinite(data.longitude)
      ) {
        const label = [data.region, data.city]
          .filter((v): v is string => Boolean(v && v.trim()))
          .join(' ')
          .trim();
        return apiSuccess({
          lat: Math.round(data.latitude * 100000) / 100000,
          lng: Math.round(data.longitude * 100000) / 100000,
          label: label || '네트워크 추정 위치',
          source: 'ip_network',
        });
      }
    }
  } catch {
    // Fallback to Seoul default
  }

  return apiSuccess({
    lat: 37.5665,
    lng: 126.978,
    label: '서울 중심 (기본 위치)',
    source: 'default',
  });
}
