import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { GET as getCarWashesRoute } from '@/app/api/car-washes/route';
import {
  estimateDriveMinutes,
  getDriveTimeStyle,
  latLngToWorldPixel,
} from '@/lib/car-wash-map-utils';
import {
  calculateDistanceKm,
  searchNearbyCarWashes,
} from '@/server/car-wash-service';

describe('car-wash-service & /api/car-washes', () => {
  it('calculates accurate Haversine distance in km', () => {
    // Gangnam Station to Jamsil Station (~7.1 km)
    const km = calculateDistanceKm(37.4979, 127.0276, 37.5133, 127.1001);
    expect(km).toBeGreaterThan(5);
    expect(km).toBeLessThan(9);
    expect(calculateDistanceKm(37.5, 127.0, 37.5, 127.0)).toBe(0);
  });

  it('filters by hand wash and automatic wash accurately', async () => {
    const handResult = await searchNearbyCarWashes({
      lat: 37.4979,
      lng: 127.0276,
      washType: 'hand',
      sortBy: 'distance',
      radiusKm: 15,
      liveOsm: '0',
    });
    expect(handResult.places.length).toBeGreaterThan(0);
    expect(
      handResult.places.every((place) => place.washTypes.includes('hand')),
    ).toBe(true);

    const autoResult = await searchNearbyCarWashes({
      lat: 37.4979,
      lng: 127.0276,
      washType: 'automatic',
      sortBy: 'distance',
      radiusKm: 15,
      liveOsm: '0',
    });
    expect(autoResult.places.length).toBeGreaterThan(0);
    expect(
      autoResult.places.every((place) => place.washTypes.includes('automatic')),
    ).toBe(true);
  });

  it('sorts by rating descending when sortBy=rating', async () => {
    const result = await searchNearbyCarWashes({
      lat: 37.4979,
      lng: 127.0276,
      washType: 'all',
      sortBy: 'rating',
      radiusKm: 20,
      liveOsm: '0',
    });
    expect(result.places.length).toBeGreaterThan(2);
    for (let i = 1; i < result.places.length; i += 1) {
      const prev = result.places[i - 1]?.rating ?? -1;
      const curr = result.places[i]?.rating ?? -1;
      expect(prev).toBeGreaterThanOrEqual(curr);
    }
  });

  it('returns 200 for valid GET /api/car-washes and 400 for invalid lat/lng', async () => {
    const validReq = new NextRequest(
      'http://localhost:3000/api/car-washes?lat=37.4979&lng=127.0276&washType=hand&sortBy=rating&liveOsm=0',
    );
    const validRes = await getCarWashesRoute(validReq);
    expect(validRes.status).toBe(200);
    const validJson = (await validRes.json()) as {
      ok: boolean;
      data: { totalCount: number; places: Array<{ rating: number | null }> };
    };
    expect(validJson.ok).toBe(true);
    expect(validJson.data.totalCount).toBeGreaterThan(0);
    expect(validJson.data.places[0]?.rating).not.toBeNull();

    const invalidReq = new NextRequest(
      'http://localhost:3000/api/car-washes?lat=999&lng=127.0276',
    );
    const invalidRes = await getCarWashesRoute(invalidReq);
    expect(invalidRes.status).toBe(400);
  });

  it('classifies drive-time map markers into green (<=10m), amber (11-20m), and rose (>20m)', () => {
    expect(estimateDriveMinutes(1.5)).toBeLessThanOrEqual(10);
    expect(getDriveTimeStyle(1.5).tier).toBe('under10');
    expect(getDriveTimeStyle(1.5).dotColorHex).toBe('#10b981');

    expect(getDriveTimeStyle(5.0).tier).toBe('under20');
    expect(getDriveTimeStyle(5.0).dotColorHex).toBe('#f59e0b');

    expect(getDriveTimeStyle(9.0).tier).toBe('over20');
    expect(getDriveTimeStyle(9.0).dotColorHex).toBe('#f43f5e');

    const pt = latLngToWorldPixel(37.4979, 127.0276, 13);
    expect(Number.isFinite(pt.x)).toBe(true);
    expect(Number.isFinite(pt.y)).toBe(true);
  });
});
