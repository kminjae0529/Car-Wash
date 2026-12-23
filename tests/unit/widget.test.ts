import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_TUNED_CAR } from '@/data/tuning-options';
import { buildIosWidgetScript } from '@/lib/lock-screen-widget';
import { sendToCarBar } from '@/lib/mac-car-bar';
import { getWidgetTarget } from '@/lib/widget-target';
import type { TunedCarState } from '@/types/wash';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';

describe('where the widget goes', () => {
  it.each([
    ['mac', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0],
    ['ios', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5],
    ['ios', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5],
    ['android', 'Mozilla/5.0 (Linux; Android 15; Pixel 9)', 5],
    ['window', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 0],
  ])('%s: %s, %i touch points', (target, userAgent, maxTouchPoints) => {
    expect(getWidgetTarget({ userAgent, maxTouchPoints })).toBe(target);
  });
});

describe('iPhone lock screen script', () => {
  const car = { name: '내 차 "번개"\n1호', status: '튜닝 완료', colorName: '미드나잇', picture: PNG };
  // The body is only parsed here, never run
  const parse = (script: string) =>
    new Function(`return async () => {${script}}`) as () => unknown;

  it('stays valid code whatever the car is called', () => {
    const script = buildIosWidgetScript(car);
    expect(() => parse(script)).not.toThrow();
    expect(script).toContain(JSON.stringify(car.name));
    expect(script).toContain('iVBORw0KGgo=');
  });

  it('leaves out anything that is not a PNG', () => {
    const script = buildIosWidgetScript({ ...car, picture: 'https://example.com/car.png' });
    expect(script).toContain('const PICTURE = "";');
    expect(script).not.toContain('example.com');
  });
});

describe('Mac menu bar app', () => {
  const state: TunedCarState = { car: DEFAULT_TUNED_CAR, snapshot: PNG, widgetSubject: 'tuned' };
  afterEach(() => vi.unstubAllGlobals());

  it('receives the picture and the whole car', async () => {
    const send = vi.fn((_url: string, _init: RequestInit) =>
      Promise.resolve(new Response(null, { status: 204 })),
    );
    vi.stubGlobal('fetch', send);
    expect(await sendToCarBar(state)).toBe(true);
    const [url, init] = send.mock.calls[0]!;
    expect(url).toBe('http://127.0.0.1:17321/sync');
    const body = JSON.parse(String(init.body)) as Record<string, string>;
    expect(body).toMatchObject({ modelNameKo: DEFAULT_TUNED_CAR.name, snapshotDataUrl: PNG });
    expect(JSON.parse(body.tunedCarState!)).toEqual(state);
  });

  it('reports that the app is not running', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('refused')));
    expect(await sendToCarBar(state)).toBe(false);
  });
});
