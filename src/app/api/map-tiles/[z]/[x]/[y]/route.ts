import type { NextRequest } from 'next/server';
import { z } from 'zod';

const TileParamSchema = z.object({
  z: z.coerce.number().int().min(10).max(18),
  x: z.coerce.number().int().min(0),
  y: z.coerce.number().int().min(0),
});

const CARTO_SUBDOMAINS = ['a', 'b', 'c', 'd'] as const;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ z: string; x: string; y: string }> },
) {
  const rawParams = await context.params;
  const parsed = TileParamSchema.safeParse(rawParams);
  if (!parsed.success) {
    return new Response('Invalid tile coordinates', { status: 400 });
  }

  const { z: zoom, x, y } = parsed.data;
  const maxIdx = 2 ** zoom - 1;
  if (x > maxIdx || y > maxIdx) {
    return new Response('Tile out of bounds', { status: 400 });
  }

  const sub = CARTO_SUBDOMAINS[(x + y) % CARTO_SUBDOMAINS.length] ?? 'a';
  const tileUrls = [
    // 512x512 HiDPI Retina tiles — razor-sharp when zoomed in, zero API key required
    `https://${sub}.basemaps.cartocdn.com/rastertiles/voyager/${zoom}/${x}/${y}@2x.png`,
    `https://${sub}.basemaps.cartocdn.com/rastertiles/voyager/${zoom}/${x}/${y}.png`,
    `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`,
  ] as const;

  for (const tileUrl of tileUrls) {
    try {
      const upstream = await fetch(tileUrl, {
        headers: {
          'User-Agent': 'CarWashGuideWebApp/1.0 (https://github.com/kminjae0529/Car-Wash)',
          Accept: 'image/png,image/*;q=0.8',
        },
        signal: AbortSignal.timeout(4500),
      });
      const contentType = upstream.headers.get('content-type') ?? '';
      if (!upstream.ok || !contentType.startsWith('image/')) {
        continue;
      }
      const buffer = await upstream.arrayBuffer();
      if (buffer.byteLength < 100) {
        continue;
      }
      return new Response(buffer, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
        },
      });
    } catch {
      // Try next tile mirror
    }
  }
  return new Response(null, { status: 502 });
}
