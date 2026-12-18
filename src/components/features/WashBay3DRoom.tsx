'use client';

import type { CarAngleId } from '@/types/wash';

export interface WashBay3DRoomProps {
  /** Continuous camera orbit angle around the parked car in degrees (0 = front, 90 = right, 180 = rear, 270 = left) */
  cameraAngleDeg: number;
  /** Optional zoom scale when focusing on a specific car part */
  zoomScale?: number;
  /** Callback when user clicks a 3D floor waypoint inside the bay */
  onWalkToDegree?: (targetDeg: number, angle: CarAngleId) => void;
}

const FLOOR_WAYPOINTS: ReadonlyArray<{
  id: string;
  label: string;
  degree: number;
  angle: CarAngleId;
  /** Exact polar placement (x = -R*sin(deg), z = +R*cos(deg)) so rotateY(+deg) brings the clicked pad directly to the viewer's feet */
  xPx: number;
  zPx: number;
}> = [
  { id: 'front', label: '정면', degree: 0, angle: 'front', xPx: 0, zPx: 410 },
  { id: 'front-right', label: '전측(우)', degree: 36, angle: 'front', xPx: -241, zPx: 332 },
  { id: 'right', label: '우측', degree: 90, angle: 'right', xPx: -410, zPx: 0 },
  { id: 'rear-right', label: '후측(우)', degree: 135, angle: 'rear', xPx: -290, zPx: -290 },
  { id: 'rear', label: '후방', degree: 180, angle: 'rear', xPx: 0, zPx: -410 },
  { id: 'rear-left', label: '후측(좌)', degree: 225, angle: 'rear', xPx: 290, zPx: -290 },
  { id: 'left', label: '좌측', degree: 270, angle: 'left', xPx: 410, zPx: 0 },
  { id: 'front-left', label: '전측(좌)', degree: 324, angle: 'front', xPx: 241, zPx: 332 },
];

export function WashBay3DRoom({
  cameraAngleDeg,
  zoomScale = 1,
  onWalkToDegree,
}: WashBay3DRoomProps) {
  const normalizedDeg = ((cameraAngleDeg % 360) + 360) % 360;

  return (
    <div
      className="wash-bay-3d-scene"
      data-testid="wash-bay-360-backdrop"
      data-camera-deg={Math.round(normalizedDeg)}
    >
      {/* 3D Camera World: Car stays parked at origin (0,0,0), positive rotateY locks room to car nose direction */}
      <div
        className="wash-bay-3d-world"
        style={{
          transform: `translateZ(${(520 + (zoomScale - 1) * 140).toFixed(1)}px) rotateX(-6deg) rotateY(${cameraAngleDeg.toFixed(2)}deg)`,
        }}
      >
        {/* Back Wall (visible behind car at 0° Front view): Korean self-wash control box & hoses */}
        <div
          className="wash-bay-3d-face wash-bay-3d-wall wash-bay-3d-wall--back"
          aria-hidden="true"
        />

        {/* Left Wall (visible behind car at 90° Right view): Detailing chemical shelves & bay divider */}
        <div
          className="wash-bay-3d-face wash-bay-3d-wall wash-bay-3d-wall--left"
          aria-hidden="true"
        />

        {/* Entrance / Shutter Wall (visible behind car at 180° Rear view): Closed roller shutter garage door */}
        <div
          className="wash-bay-3d-face wash-bay-3d-wall wash-bay-3d-wall--front"
          aria-hidden="true"
        />

        {/* Right Wall (visible behind car at 270° Left view): Vacuum / air-gun station & hoses */}
        <div
          className="wash-bay-3d-face wash-bay-3d-wall wash-bay-3d-wall--right"
          aria-hidden="true"
        />

        {/* Ceiling with Glowing Hexagonal LED Detailing Lights */}
        <div
          className="wash-bay-3d-face wash-bay-3d-ceiling"
          aria-hidden="true"
        >
          <div className="wash-bay-3d-hex-lights" />
        </div>

        {/* Wet Dark-Gray Epoxy Floor with White Parking Bay Lines, Central Drainage Grate & 3D Roadview Floor Pads */}
        <div className="wash-bay-3d-face wash-bay-3d-floor">
          <div className="wash-bay-3d-parking-box" aria-hidden="true">
            <div className="wash-bay-3d-grate" />
          </div>
          {onWalkToDegree
            ? FLOOR_WAYPOINTS.map((wp) => {
                const diff = Math.abs(
                  (((normalizedDeg - wp.degree + 540) % 360) - 180),
                );
                const isHere = diff < 22;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    data-testid={`floor-3d-waypoint-${wp.id}`}
                    aria-label={`${wp.label} 바닥 지점으로 걸어 이동`}
                    aria-pressed={isHere}
                    onClick={(e) => {
                      e.stopPropagation();
                      onWalkToDegree(wp.degree, wp.angle);
                    }}
                    style={{
                      left: `calc(50% + ${wp.xPx}px)`,
                      top: `calc(50% + ${wp.zPx}px)`,
                    }}
                    className={`wash-bay-3d-floor-pad ${
                      isHere ? 'wash-bay-3d-floor-pad--active' : ''
                    }`}
                  >
                    <span className="wash-bay-3d-floor-pad-ring" />
                    <span className="wash-bay-3d-floor-pad-label">
                      {wp.label}
                    </span>
                  </button>
                );
              })
            : null}
        </div>
      </div>
    </div>
  );
}
