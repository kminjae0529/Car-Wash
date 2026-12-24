import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_TUNED_CAR } from '@/data/tuning-options';
import { buildIosWidgetScript } from '@/lib/lock-screen-widget';
import { toLocalDate } from '@/lib/wash-log-storage';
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
  const state: TunedCarState = {
    car: DEFAULT_TUNED_CAR,
    snapshot: PNG,
    widgetSubject: 'tuned',
    updatedAt: 50,
  };
  let stored: Map<string, string>;
  const load = async () => {
    vi.resetModules();
    return {
      bar: await import('@/lib/mac-car-bar'),
      storage: await import('@/lib/tuned-car-storage'),
    };
  };

  beforeEach(() => {
    stored = new Map();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => stored.set(key, value),
      },
      addEventListener: () => {},
    });
    return () => vi.unstubAllGlobals();
  });

  it('receives the picture and the whole car, and is remembered', async () => {
    const { bar } = await load();
    const send = vi.fn((_url: string, _init: RequestInit) =>
      Promise.resolve(new Response(null, { status: 204 })),
    );
    vi.stubGlobal('fetch', send);
    expect(bar.isCarBarLinked()).toBe(false);
    expect(await bar.sendToCarBar(bar.describeTunedCar(state))).toBe('sent');
    expect(bar.isCarBarLinked()).toBe(true);
    const [url, init] = send.mock.calls[0]!;
    expect(url).toBe('http://127.0.0.1:17321/sync');
    const body = JSON.parse(String(init.body)) as Record<string, string>;
    expect(body).toMatchObject({ modelNameKo: DEFAULT_TUNED_CAR.name, snapshotDataUrl: PNG });
    expect(JSON.parse(body.tunedCarState!)).toEqual(state);
  });

  it('tells an app that is off from an app with a newer car', async () => {
    const { bar } = await load();
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('refused')));
    expect(await bar.sendToCarBar(bar.describeTunedCar(state))).toBe('offline');
    expect(await bar.pullFromCarBar()).toBe(false);
    expect(bar.isCarBarLinked()).toBe(false);
    vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 409 })));
    expect(await bar.sendToCarBar(bar.describeTunedCar(state))).toBe('stale');
  });

  it('takes over the car of the menu bar only when it is newer', async () => {
    const { bar, storage } = await load();
    const answer = (updatedAt: number, name: string) =>
      vi.stubGlobal('fetch', () =>
        Promise.resolve(
          Response.json({
            tunedCarState: JSON.stringify({ ...state, updatedAt, car: { ...state.car, name } }),
          }),
        ),
      );
    answer(50, '상단바 차');
    expect(await bar.pullFromCarBar()).toBe(true);
    expect(storage.getClientTunedCarState()).toMatchObject({ updatedAt: 50, car: { name: '상단바 차' } });
    answer(40, '옛날 차');
    await bar.pullFromCarBar();
    expect(storage.getClientTunedCarState().car.name).toBe('상단바 차');
    // A new picture keeps the time, a new part does not
    expect(storage.updateTunedCar({ snapshot: PNG }).updatedAt).toBe(50);
    expect(storage.updateTunedCar({ car: DEFAULT_TUNED_CAR }).updatedAt).toBeGreaterThan(50);
    expect(storage.applyNewerTunedCar('{broken')).toBe(false);
  });
});

it('writes a wash day as a date on the local calendar', () => {
  expect(toLocalDate(new Date(2026, 11, 5, 0, 30).toISOString())).toBe('2026-12-05');
  expect(toLocalDate('soon')).toBeNull();
});
