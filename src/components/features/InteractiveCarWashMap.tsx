'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Minus, Plus, Route } from 'lucide-react';
import {
  getDriveTimeStyle,
  latLngToWorldPixel,
  OSM_TILE_SIZE,
} from '@/lib/car-wash-map-utils';
import type { CarWashPlace } from '@/types/wash';

export interface OsrmRouteOverlay {
  source: 'osrm_live' | 'estimated';
  distanceKm: number;
  durationMin: number;
  coordinates: Array<[number, number]>; // [lng, lat][]
}

export interface InteractiveCarWashMapProps {
  center: { lat: number; lng: number };
  places: readonly CarWashPlace[];
  selectedPlaceId: string | null;
  onSelectPlace: (placeId: string) => void;
  routeOverlay?: OsrmRouteOverlay | null;
}

const MIN_ZOOM = 7;
const MAX_ZOOM = 19;

function clampZoom(z: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
}

function buildTileList(
  tileZoom: number,
  currentZoom: number,
  topLeftWorldX: number,
  topLeftWorldY: number,
  viewport: { width: number; height: number },
): Array<{
  key: string;
  src: string;
  left: number;
  top: number;
  size: number;
}> {
  const tileScale = 2 ** (currentZoom - tileZoom);
  const renderedTileSize = OSM_TILE_SIZE * tileScale;
  const maxTileIdx = 2 ** tileZoom - 1;
  const minTx = Math.floor(topLeftWorldX / renderedTileSize);
  const maxTx = Math.floor(
    (topLeftWorldX + viewport.width) / renderedTileSize,
  );
  const minTy = Math.max(0, Math.floor(topLeftWorldY / renderedTileSize));
  const maxTy = Math.min(
    maxTileIdx,
    Math.floor((topLeftWorldY + viewport.height) / renderedTileSize),
  );

  const list: Array<{
    key: string;
    src: string;
    left: number;
    top: number;
    size: number;
  }> = [];
  for (let tx = minTx; tx <= maxTx; tx += 1) {
    const wrappedTx =
      ((tx % (maxTileIdx + 1)) + (maxTileIdx + 1)) % (maxTileIdx + 1);
    for (let ty = minTy; ty <= maxTy; ty += 1) {
      list.push({
        key: `osm4-${tileZoom}-${tx}-${ty}`,
        src: `/api/map-tiles/${tileZoom}/${wrappedTx}/${ty}?v=osm4`,
        left: tx * renderedTileSize - topLeftWorldX,
        top: ty * renderedTileSize - topLeftWorldY,
        // +0.6px prevents sub-pixel hairline seams during fractional trackpad zoom
        size: renderedTileSize + 0.6,
      });
    }
  }
  return list;
}

/**
 * Computes a comfortable zoom & pan so both "내 위치" and the nearest car washes
 * (or selected place) fit clearly inside the map viewport without clipping off-screen.
 */
function computeFitCamera(
  center: { lat: number; lng: number },
  places: readonly CarWashPlace[],
  viewport: { width: number; height: number },
): { zoom: number; panX: number; panY: number } {
  const targets = places.slice(0, 5);
  if (targets.length === 0) {
    return { zoom: 13.5, panX: 0, panY: 0 };
  }

  let minLat = center.lat;
  let maxLat = center.lat;
  let minLng = center.lng;
  let maxLng = center.lng;

  for (const p of targets) {
    if (p.lat < minLat) minLat = p.lat;
    if (p.lat > maxLat) maxLat = p.lat;
    if (p.lng < minLng) minLng = p.lng;
    if (p.lng > maxLng) maxLng = p.lng;
  }

  const padW = Math.max(180, viewport.width * 0.72);
  const padH = Math.max(160, viewport.height * 0.66);

  let bestZoom = 14;
  for (let z = 14.5; z >= 11; z -= 0.25) {
    const tl = latLngToWorldPixel(maxLat, minLng, z);
    const br = latLngToWorldPixel(minLat, maxLng, z);
    if (br.x - tl.x <= padW && br.y - tl.y <= padH) {
      bestZoom = z;
      break;
    }
    bestZoom = z;
  }

  const midLat = (minLat + maxLat) / 2;
  const midLng = (minLng + maxLng) / 2;
  const centerPx = latLngToWorldPixel(center.lat, center.lng, bestZoom);
  const midPx = latLngToWorldPixel(midLat, midLng, bestZoom);

  return {
    zoom: clampZoom(bestZoom),
    panX: centerPx.x - midPx.x,
    panY: centerPx.y - midPx.y,
  };
}

export function InteractiveCarWashMap({
  center,
  places,
  selectedPlaceId,
  onSelectPlace,
  routeOverlay = null,
}: InteractiveCarWashMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState({ width: 760, height: 420 });
  const [camera, setCamera] = useState(() =>
    computeFitCamera(center, places, { width: 760, height: 420 }),
  );
  const [fitKey, setFitKey] = useState(
    `${center.lat.toFixed(4)},${center.lng.toFixed(4)},${places[0]?.id ?? ''}`,
  );
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const currentFitKey = `${center.lat.toFixed(4)},${center.lng.toFixed(4)},${places[0]?.id ?? ''}`;
  if (currentFitKey !== fitKey) {
    setFitKey(currentFitKey);
    setCamera(computeFitCamera(center, places, viewport));
  }

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewport({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /**
   * Cursor-anchored continuous zoom: keeps the map coordinate under (anchorX, anchorY)
   * pinned to the same screen pixel while zooming smoothly.
   */
  const zoomAtPoint = useCallback(
    (deltaZoom: number, anchorX: number, anchorY: number) => {
      setCamera((prev) => {
        const nextZoom = clampZoom(prev.zoom + deltaZoom);
        if (Math.abs(nextZoom - prev.zoom) < 0.0001) return prev;
        const scaleFactor = 2 ** (nextZoom - prev.zoom);
        const offsetFromCenterX = anchorX - viewport.width / 2;
        const offsetFromCenterY = anchorY - viewport.height / 2;
        const nextPanX =
          (prev.panX - offsetFromCenterX) * scaleFactor + offsetFromCenterX;
        const nextPanY =
          (prev.panY - offsetFromCenterY) * scaleFactor + offsetFromCenterY;
        return { zoom: nextZoom, panX: nextPanX, panY: nextPanY };
      });
    },
    [viewport.width, viewport.height],
  );

  // Trackpad pinch-to-zoom (ctrlKey + wheel) & wheel zoom with non-passive listener
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      const anchorX = event.clientX - rect.left;
      const anchorY = event.clientY - rect.top;

      // MacBook trackpad pinch fires wheel with ctrlKey=true; normal wheel/two-finger scroll has ctrlKey=false
      const sensitivity = event.ctrlKey ? 0.014 : 0.0028;
      const rawDelta = -event.deltaY * sensitivity;
      const clampedDelta = Math.max(-0.85, Math.min(0.85, rawDelta));
      if (Math.abs(clampedDelta) < 0.001) return;
      zoomAtPoint(clampedDelta, anchorX, anchorY);
    };

    // Safari trackpad pinch fallback (prevent native browser zoom on map)
    const preventGesture = (event: Event) => {
      event.preventDefault();
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    el.addEventListener('gesturestart', preventGesture, { passive: false });
    el.addEventListener('gesturechange', preventGesture, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('gesturestart', preventGesture);
      el.removeEventListener('gesturechange', preventGesture);
    };
  }, [zoomAtPoint]);

  const { zoom, panX, panY } = camera;

  // Debounce integer tileZoom slightly during rapid trackpad pinch/wheel so existing
  // tiles scale smoothly without bursting OSM, and keep a base underlay zoom layer so
  // zooming in or out NEVER flashes blank/white tiles.
  const targetTileZoom = Math.min(19, Math.max(7, Math.round(zoom)));
  const [activeTileZoom, setActiveTileZoom] = useState(targetTileZoom);
  const [underlayTileZoom, setUnderlayTileZoom] = useState<number | null>(null);

  useEffect(() => {
    if (targetTileZoom === activeTileZoom) return;
    const timer = window.setTimeout(() => {
      setUnderlayTileZoom(activeTileZoom);
      setActiveTileZoom(targetTileZoom);
    }, 110);
    return () => window.clearTimeout(timer);
  }, [targetTileZoom, activeTileZoom]);

  const centerWorld = useMemo(
    () => latLngToWorldPixel(center.lat, center.lng, zoom),
    [center.lat, center.lng, zoom],
  );

  const viewCenterWorldX = centerWorld.x - panX;
  const viewCenterWorldY = centerWorld.y - panY;
  const topLeftWorldX = viewCenterWorldX - viewport.width / 2;
  const topLeftWorldY = viewCenterWorldY - viewport.height / 2;

  const underlayTiles = useMemo(() => {
    if (underlayTileZoom === null || underlayTileZoom === activeTileZoom) {
      return [];
    }
    // Only render underlay if within 2 zoom levels (keeps tile count tiny)
    if (Math.abs(zoom - underlayTileZoom) > 2.2) {
      return [];
    }
    return buildTileList(
      underlayTileZoom,
      zoom,
      topLeftWorldX,
      topLeftWorldY,
      viewport,
    );
  }, [
    underlayTileZoom,
    activeTileZoom,
    zoom,
    topLeftWorldX,
    topLeftWorldY,
    viewport,
  ]);

  const tiles = useMemo(
    () =>
      buildTileList(
        activeTileZoom,
        zoom,
        topLeftWorldX,
        topLeftWorldY,
        viewport,
      ),
    [activeTileZoom, zoom, topLeftWorldX, topLeftWorldY, viewport],
  );

  const userPinPos = {
    left: centerWorld.x - topLeftWorldX,
    top: centerWorld.y - topLeftWorldY,
  };

  const markerItems = useMemo(
    () =>
      places.slice(0, 24).map((place) => {
        const pos = latLngToWorldPixel(place.lat, place.lng, zoom);
        return {
          place,
          left: pos.x - topLeftWorldX,
          top: pos.y - topLeftWorldY,
          drive: getDriveTimeStyle(place.distanceKm),
        };
      }),
    [places, zoom, topLeftWorldX, topLeftWorldY],
  );

  const routeSvgPath = useMemo(() => {
    if (!routeOverlay || routeOverlay.coordinates.length < 2) return null;
    const points = routeOverlay.coordinates.map(([lng, lat]) => {
      const world = latLngToWorldPixel(lat, lng, zoom);
      const x = world.x - topLeftWorldX;
      const y = world.y - topLeftWorldY;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return points.join(' ');
  }, [routeOverlay, zoom, topLeftWorldX, topLeftWorldY]);

  const routeColorHex = useMemo(() => {
    if (!routeOverlay) return '#0284c7';
    if (routeOverlay.durationMin <= 10) return '#10b981';
    if (routeOverlay.durationMin <= 20) return '#f59e0b';
    return '#f43f5e';
  }, [routeOverlay]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStartRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      originX: panX,
      originY: panY,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    setCamera((prev) => ({
      ...prev,
      panX: start.originX + (event.clientX - start.pointerX),
      panY: start.originY + (event.clientY - start.pointerY),
    }));
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const handleDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    zoomAtPoint(1, event.clientX - rect.left, event.clientY - rect.top);
  };

  return (
    <div
      ref={containerRef}
      data-testid="car-wash-interactive-map"
      className="@container relative h-[380px] w-full touch-none select-none overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-[440px]"
    >
      {/* Full-Bleed Interactive Tile, Route & Marker Viewport */}
      <div
        role="region"
        aria-label="내 위치 주변 세차장 지도 (트랙패드 핀치/휠 확대·축소, 드래그 이동)"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        className="relative h-full w-full cursor-grab active:cursor-grabbing"
      >
        {/* Underlay previous zoom layer — keeps map visible while new zoom tiles load */}
        {underlayTiles.map((tile) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`underlay-${tile.key}`}
            src={tile.src}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            className="pointer-events-none absolute max-w-none"
            style={{
              left: tile.left,
              top: tile.top,
              width: tile.size,
              height: tile.size,
            }}
          />
        ))}

        {/* Primary OpenStreetMap Street Tiles (watermark-free, auto-retry once on transient error) */}
        {tiles.map((tile) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={tile.key}
            src={tile.src}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            onError={(e) => {
              const img = e.currentTarget;
              if (!img.dataset.retried) {
                img.dataset.retried = '1';
                window.setTimeout(() => {
                  img.src = `${tile.src}&r=1`;
                }, 400);
              } else {
                img.style.opacity = '0';
              }
            }}
            className="pointer-events-none absolute max-w-none"
            style={{
              left: tile.left,
              top: tile.top,
              width: tile.size,
              height: tile.size,
            }}
          />
        ))}

        {/* Real OSRM Road Driving Route Polyline Overlay */}
        {routeSvgPath ? (
          <svg
            width={viewport.width}
            height={viewport.height}
            viewBox={`0 0 ${viewport.width} ${viewport.height}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10"
          >
            <polyline
              points={routeSvgPath}
              fill="none"
              stroke="#ffffff"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.88"
            />
            <polyline
              points={routeSvgPath}
              fill="none"
              stroke={routeColorHex}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : null}

        {/* My Location Blue Pulsing Dot */}
        <div
          title="내 위치"
          data-testid="map-my-location-pin"
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
          style={{ left: userPinPos.left, top: userPinPos.top }}
        >
          <span className="absolute -inset-3 animate-ping rounded-full bg-sky-500/35" />
          <span className="relative flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-sky-600 shadow-md" />
        </div>

        {/* Color-Coded Car Wash Markers */}
        {markerItems.map(({ place, left, top, drive }) => {
          const isSelected = selectedPlaceId === place.id;
          return (
            <button
              key={place.id}
              type="button"
              data-testid={`map-pin-${place.id}`}
              data-drive-tier={drive.tier}
              aria-label={`${place.name} · ${drive.label}`}
              aria-pressed={isSelected}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPlace(place.id);
              }}
              className={`absolute w-max transition-transform ${
                isSelected ? 'z-30 scale-110' : 'z-20 hover:z-30 hover:scale-105'
              }`}
              style={{
                left,
                top,
                // Keep the map coordinate intact, but keep the label inside the viewport.
                visibility: left < 0 || left > viewport.width || top < 0 || top > viewport.height
                  ? 'hidden'
                  : 'visible',
                translate: `clamp(${12 - left}px, -50%, calc(100cqw - ${left + 12}px - 100%)) -50%`,
              }}
            >
              <span
                className={`inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-0.5 text-xs font-bold whitespace-nowrap shadow-md ${
                  drive.pinBgClass
                } ${isSelected ? `ring-4 ${drive.pinRingClass}` : ''}`}
              >
                <span>{drive.shortLabel}</span>
                {isSelected ? (
                  <span className="max-w-[130px] truncate border-l border-white/40 pl-1.5 text-xs">
                    {place.name}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      {/* Top-Left OSRM Real Road Route Summary Pill */}
      {routeOverlay ? (
        <div
          data-testid="map-osrm-route-badge"
          className="pointer-events-none absolute top-3 left-3 z-40 inline-flex max-w-[calc(100%_-_76px)] items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-900 shadow-sm backdrop-blur-xs"
        >
          <Route className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
          <span>
            {routeOverlay.source === 'osrm_live' ? 'OSRM 실제 도로 경로' : '예상 경로'} ·{' '}
            <strong style={{ color: routeColorHex }}>
              차량 약 {routeOverlay.durationMin}분
            </strong>{' '}
            ({routeOverlay.distanceKm.toFixed(1)}km)
          </span>
        </div>
      ) : null}

      {/* Top-Right Zoom & Re-center Controls */}
      <div className="absolute top-3 right-3 z-40 flex flex-col gap-1.5">
        <button
          type="button"
          aria-label="지도 확대"
          data-testid="map-zoom-in-btn"
          onClick={() =>
            zoomAtPoint(1, viewport.width / 2, viewport.height / 2)
          }
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-800 shadow-sm hover:bg-slate-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="지도 축소"
          data-testid="map-zoom-out-btn"
          onClick={() =>
            zoomAtPoint(-1, viewport.width / 2, viewport.height / 2)
          }
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-800 shadow-sm hover:bg-slate-50"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="내 위치와 주변 세차장 한눈에 보기"
          data-testid="map-recenter-btn"
          onClick={() => setCamera(computeFitCamera(center, places, viewport))}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-sky-700 shadow-sm hover:bg-sky-50"
        >
          <Crosshair className="h-4 w-4" aria-hidden="true" />
        </button>
        <div
          data-testid="map-zoom-level-badge"
          className="pointer-events-none rounded-lg border border-slate-200/80 bg-white/90 px-1.5 py-0.5 text-center font-mono text-[11px] font-bold text-slate-600 shadow-xs"
        >
          z{zoom.toFixed(1)}
        </div>
      </div>

      {/* Bottom-Left Travel Time Color Legend */}
      <div
        data-testid="map-color-legend"
        className="pointer-events-none absolute bottom-3 left-3 z-40 flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm backdrop-blur-xs"
      >
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-600 ring-1 ring-sky-200" />
          내 위치
        </span>
        <span className="inline-flex items-center gap-1 text-emerald-800">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          10분 이내
        </span>
        <span className="inline-flex items-center gap-1 text-amber-800">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
          11~20분
        </span>
        <span className="inline-flex items-center gap-1 text-rose-800">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
          21분 이상
        </span>
      </div>

      {/* Bottom-Right Gesture Hint & Attribution */}
      <div className="pointer-events-none absolute right-3 bottom-2.5 z-40 rounded-lg bg-white/90 px-2 py-0.5 text-[11px] font-medium text-slate-600 shadow-xs">
        트랙패드 핀치·휠 확대/축소 · © OpenStreetMap · OSRM
      </div>
    </div>
  );
}
