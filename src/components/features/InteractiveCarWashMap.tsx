'use client';

import { useMemo, useRef, useState } from 'react';
import { Crosshair, Minus, Plus } from 'lucide-react';
import {
  getDriveTimeStyle,
  latLngToWorldPixel,
  OSM_TILE_SIZE,
} from '@/lib/car-wash-map-utils';
import type { CarWashPlace } from '@/types/wash';

export interface InteractiveCarWashMapProps {
  center: { lat: number; lng: number };
  places: readonly CarWashPlace[];
  selectedPlaceId: string | null;
  onSelectPlace: (placeId: string) => void;
}

const VIEW_WIDTH = 640;
const VIEW_HEIGHT = 360;
const MIN_ZOOM = 11;
const MAX_ZOOM = 16;

export function InteractiveCarWashMap({
  center,
  places,
  selectedPlaceId,
  onSelectPlace,
}: InteractiveCarWashMapProps) {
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

  const centerWorld = useMemo(
    () => latLngToWorldPixel(center.lat, center.lng, zoom),
    [center.lat, center.lng, zoom],
  );

  const viewCenterWorldX = centerWorld.x - pan.x;
  const viewCenterWorldY = centerWorld.y - pan.y;
  const topLeftWorldX = viewCenterWorldX - VIEW_WIDTH / 2;
  const topLeftWorldY = viewCenterWorldY - VIEW_HEIGHT / 2;

  const tiles = useMemo(() => {
    const maxTileIdx = 2 ** zoom - 1;
    const minTx = Math.floor(topLeftWorldX / OSM_TILE_SIZE);
    const maxTx = Math.floor((topLeftWorldX + VIEW_WIDTH) / OSM_TILE_SIZE);
    const minTy = Math.max(0, Math.floor(topLeftWorldY / OSM_TILE_SIZE));
    const maxTy = Math.min(
      maxTileIdx,
      Math.floor((topLeftWorldY + VIEW_HEIGHT) / OSM_TILE_SIZE),
    );

    const list: Array<{
      key: string;
      src: string;
      left: number;
      top: number;
    }> = [];
    for (let tx = minTx; tx <= maxTx; tx += 1) {
      const wrappedTx = ((tx % (maxTileIdx + 1)) + (maxTileIdx + 1)) % (maxTileIdx + 1);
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
  }, [zoom, topLeftWorldX, topLeftWorldY]);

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
      data-testid="car-wash-interactive-map"
      className="relative h-[320px] w-full select-none overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-[360px]"
    >
      {/* Interactive Tile & Marker Viewport */}
      <div
        role="region"
        aria-label="내 위치 주변 세차장 지도 (드래그하여 이동)"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative h-full w-full cursor-grab active:cursor-grabbing"
      >
        <div
          className="absolute top-1/2 left-1/2"
          style={{
            width: VIEW_WIDTH,
            height: VIEW_HEIGHT,
            transform: 'translate(-50%, -50%)',
          }}
        >
          {/* OpenStreetMap Street Tiles */}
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

          {/* My Location Blue Pulsing Dot */}
          <div
            title="내 위치"
            data-testid="map-my-location-pin"
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
            style={{ left: userPinPos.left, top: userPinPos.top }}
          >
            <span className="absolute -inset-2.5 animate-ping rounded-full bg-sky-500/35" />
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
                  className={`inline-flex items-center gap-1 rounded-full border-2 px-2 py-0.5 text-[11px] font-extrabold whitespace-nowrap shadow-md ${
                    drive.pinBgClass
                  } ${isSelected ? `ring-4 ${drive.pinRingClass}` : ''}`}
                >
                  <span>{drive.shortLabel}</span>
                  {isSelected ? (
                    <span className="max-w-[110px] truncate border-l border-white/40 pl-1 text-[10px]">
                      {place.name}
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Top-Right Zoom & Re-center Controls */}
      <div className="absolute top-3 right-3 z-40 flex flex-col gap-1.5">
        <button
          type="button"
          aria-label="지도 확대"
          data-testid="map-zoom-in-btn"
          onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + 1))}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-800 shadow-sm hover:bg-slate-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="지도 축소"
          data-testid="map-zoom-out-btn"
          onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - 1))}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-800 shadow-sm hover:bg-slate-50"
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
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-sky-700 shadow-sm hover:bg-sky-50"
        >
          <Crosshair className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Bottom-Left Travel Time Color Legend */}
      <div
        data-testid="map-color-legend"
        className="pointer-events-none absolute bottom-2.5 left-2.5 z-40 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/90 bg-white/95 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 shadow-sm backdrop-blur-xs"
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
      <div className="pointer-events-none absolute right-2.5 bottom-2 z-40 rounded bg-white/85 px-1.5 py-0.5 text-[9px] font-medium text-slate-600">
        © OpenStreetMap
      </div>
    </div>
  );
}
