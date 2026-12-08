'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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

const MIN_ZOOM = 11;
const MAX_ZOOM = 16;

export function InteractiveCarWashMap({
  center,
  places,
  selectedPlaceId,
  onSelectPlace,
  routeOverlay = null,
}: InteractiveCarWashMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState({ width: 760, height: 420 });
  const [zoom, setZoom] = useState(13);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [centerKey, setCenterKey] = useState(
    `${center.lat.toFixed(4)},${center.lng.toFixed(4)}`,
  );
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const currentCenterKey = `${center.lat.toFixed(4)},${center.lng.toFixed(4)}`;
  if (currentCenterKey !== centerKey) {
    setCenterKey(currentCenterKey);
    setPan({ x: 0, y: 0 });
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

  const centerWorld = useMemo(
    () => latLngToWorldPixel(center.lat, center.lng, zoom),
    [center.lat, center.lng, zoom],
  );

  const viewCenterWorldX = centerWorld.x - pan.x;
  const viewCenterWorldY = centerWorld.y - pan.y;
  const topLeftWorldX = viewCenterWorldX - viewport.width / 2;
  const topLeftWorldY = viewCenterWorldY - viewport.height / 2;

  const tiles = useMemo(() => {
    const maxTileIdx = 2 ** zoom - 1;
    const minTx = Math.floor(topLeftWorldX / OSM_TILE_SIZE);
    const maxTx = Math.floor((topLeftWorldX + viewport.width) / OSM_TILE_SIZE);
    const minTy = Math.max(0, Math.floor(topLeftWorldY / OSM_TILE_SIZE));
    const maxTy = Math.min(
      maxTileIdx,
      Math.floor((topLeftWorldY + viewport.height) / OSM_TILE_SIZE),
    );

    const list: Array<{
      key: string;
      src: string;
      left: number;
      top: number;
    }> = [];
    for (let tx = minTx; tx <= maxTx; tx += 1) {
      const wrappedTx =
        ((tx % (maxTileIdx + 1)) + (maxTileIdx + 1)) % (maxTileIdx + 1);
      for (let ty = minTy; ty <= maxTy; ty += 1) {
        list.push({
          key: `${zoom}-${tx}-${ty}`,
          src: `/api/map-tiles/${zoom}/${wrappedTx}/${ty}`,
          left: tx * OSM_TILE_SIZE - topLeftWorldX,
          top: ty * OSM_TILE_SIZE - topLeftWorldY,
        });
      }
    }
    return list;
  }, [zoom, topLeftWorldX, topLeftWorldY, viewport.width, viewport.height]);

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
      originX: pan.x,
      originY: pan.y,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    setPan({
      x: start.originX + (event.clientX - start.pointerX),
      y: start.originY + (event.clientY - start.pointerY),
    });
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  return (
    <div
      ref={containerRef}
      data-testid="car-wash-interactive-map"
      className="relative h-[380px] w-full select-none overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-[440px]"
    >
      {/* Full-Bleed Interactive Tile, Route & Marker Viewport */}
      <div
        role="region"
        aria-label="내 위치 주변 세차장 지도 (드래그하여 이동)"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative h-full w-full cursor-grab active:cursor-grabbing"
      >
        {/* Clean Voyager / OpenStreetMap Street Tiles */}
        {tiles.map((tile) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={tile.key}
            src={tile.src}
            alt=""
            aria-hidden="true"
            draggable={false}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.opacity = '0';
            }}
            className="pointer-events-none absolute h-[256px] w-[256px] max-w-none"
            style={{ left: tile.left, top: tile.top }}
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
              className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform ${
                isSelected ? 'z-30 scale-110' : 'z-20 hover:z-30 hover:scale-105'
              }`}
              style={{ left, top }}
            >
              <span
                className={`inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-0.5 text-[11px] font-extrabold whitespace-nowrap shadow-md ${
                  drive.pinBgClass
                } ${isSelected ? `ring-4 ${drive.pinRingClass}` : ''}`}
              >
                <span>{drive.shortLabel}</span>
                {isSelected ? (
                  <span className="max-w-[130px] truncate border-l border-white/40 pl-1.5 text-[11px]">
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
          className="pointer-events-none absolute top-3 left-3 z-40 inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/95 px-3 py-1.5 text-xs font-extrabold text-slate-900 shadow-sm backdrop-blur-xs"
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
          onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + 1))}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-800 shadow-sm hover:bg-slate-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="지도 축소"
          data-testid="map-zoom-out-btn"
          onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - 1))}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-800 shadow-sm hover:bg-slate-50"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="내 위치 중심으로 이동"
          data-testid="map-recenter-btn"
          onClick={() => {
            setZoom(13);
            setPan({ x: 0, y: 0 });
          }}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-sky-700 shadow-sm hover:bg-sky-50"
        >
          <Crosshair className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Bottom-Left Travel Time Color Legend */}
      <div
        data-testid="map-color-legend"
        className="pointer-events-none absolute bottom-3 left-3 z-40 flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white/95 px-3 py-1.5 text-[11px] font-bold text-slate-700 shadow-sm backdrop-blur-xs"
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

      {/* Bottom-Right OSM Attribution */}
      <div className="pointer-events-none absolute right-3 bottom-2.5 z-40 rounded bg-white/90 px-1.5 py-0.5 text-[9px] font-medium text-slate-600">
        © OpenStreetMap · CARTO · OSRM
      </div>
    </div>
  );
}
