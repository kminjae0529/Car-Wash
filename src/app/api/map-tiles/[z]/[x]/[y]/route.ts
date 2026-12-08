import type { NextRequest } from 'next/server';
import { z } from 'zod';

const TileParamSchema = z.object({
  z: z.coerce.number().int().min(10).max(17),
  x: z.coerce.number().int().min(0),
  y: z.coerce.number().int().min(0),
});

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

  const tileUrls = [
    `https://a.basemaps.cartocdn.com/rastertiles/voyager/${zoom}/${x}/${y}.png`,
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
      if (!upstream.ok) {
        continue;
      }
      const buffer = await upstream.arrayBuffer();
      return new Response(buffer, {
        status: 200,
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
        },
      });
    } catch {
      // Try next tile mirror
    }
  }
  return new Response(null, { status: 502 });
}
