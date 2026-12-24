"""360° 턴테이블 사진에서 차량 3D 메시(visual hull)를 복원합니다.

사진 실루엣만으로 카메라(거리·높이·중심)를 역산하고, 모든 실루엣을 만족하는 부피를
메시로 만들어 public/models/photo3d/<vehicleId>.glb 로 저장합니다. 색은 런타임에
WashBay3DCanvas가 원본 사진을 메시에 투영해 입힙니다.

사용법:
  pip install numpy scipy scikit-image pillow trimesh fast-simplification
  python3 scripts/build-photo-meshes.py [vehicleId ...]
"""
import os

os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

import json
import subprocess
import sys
from multiprocessing import Pool
from pathlib import Path

import fast_simplification
import numpy as np
import trimesh
from PIL import Image
from scipy import ndimage as nd
from scipy.optimize import minimize
from skimage.measure import marching_cubes

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public/models/photo3d"
MANIFEST = ROOT / "src/data/vehicle-photo-meshes.json"
WIDTH = 940  # 계산용 기준 폭. 카메라 값은 폭으로 정규화해 저장
SIDE_LENGTH_M = 4.7
MAX_MISS = 0.012  # 메시가 덮지 못한 실루엣 비율 허용치
FACES = 10000

LIST_FRAMES = """
import { getVehicleTurntableData } from './src/data/vehicle-photos.ts';
import { readdirSync } from 'node:fs';
const out = {};
for (const id of readdirSync('public/cars')) {
  const t = getVehicleTurntableData(id);
  if (t.mode === 'vr360') out[id] = t.frames.map((f) => [f.src, f.degree]);
}
console.log(JSON.stringify(out));
"""


def list_frames():
    result = subprocess.run(
        ["node", "--experimental-strip-types", "--no-warnings",
         "--input-type=module", "-e", LIST_FRAMES],
        cwd=ROOT, capture_output=True, text=True, check=True)
    return json.loads(result.stdout)


def load_mask(src):
    img = Image.open(ROOT / "public" / src.lstrip("/")).convert("RGBA")
    height = round(img.height * WIDTH / img.width)
    alpha = np.array(img.getchannel("A").resize((WIDTH, height), Image.BILINEAR))
    mask = nd.binary_closing(np.pad(alpha >= 235, 4), iterations=3)
    labels, count = nd.label(nd.binary_fill_holes(mask)[4:-4, 4:-4])
    sizes = nd.sum(labels > 0, labels, range(1, count + 1))
    return labels == 1 + int(np.argmax(sizes))


def project(points, yaw, cam, scale):
    dist, pitch, cx, cy = cam[:4]
    back = np.array([np.sin(yaw) * np.cos(pitch), np.sin(pitch), np.cos(yaw) * np.cos(pitch)])
    right = np.array([np.cos(yaw), 0, -np.sin(yaw)])
    up = np.cross(back, right)
    depth = dist - points @ back
    focal = scale * dist
    return cx + focal * (points @ right) / depth, cy - focal * (points @ up) / depth


def grid(step):
    axes = [np.arange(-a, a, step) for a in (1.35, 1.35, 2.9)]
    return np.stack(np.meshgrid(*axes, indexing="ij"), -1).astype("f4"), axes


def miss_rate(cam, points, masks, yaws, scale, step):
    height, width = masks.shape[1:]
    if not 3.5 < cam[0] < 60:
        return 1.0
    inside = points
    for mask, yaw in zip(masks, yaws):
        x, y = project(inside, yaw + cam[4], cam, scale)
        xi = np.clip(np.rint(x), 0, width - 1).astype(int)
        yi = np.clip(np.rint(y), 0, height - 1).astype(int)
        inside = inside[mask[yi, xi]]
    if len(inside) < 50:
        return 1.0
    cell = max(1, round(scale * step))
    missed = total = 0
    for mask, yaw in zip(masks, yaws):
        x, y = project(inside, yaw + cam[4], cam, scale)
        cover = np.zeros((height // cell + 2, width // cell + 2), bool)
        cover[np.clip(y // cell, 0, height // cell).astype(int),
              np.clip(x // cell, 0, width // cell).astype(int)] = True
        cover = nd.binary_dilation(cover)
        cover = cover.repeat(cell, 0).repeat(cell, 1)[:height, :width]
        missed += (mask & ~cover).sum()
        total += mask.sum()
    return missed / total


def calibrate(masks, yaws, scale):
    height = masks.shape[1]
    rows = np.flatnonzero(masks.any((0, 2)))
    center = [WIDTH / 2, (rows[0] + rows[-1]) / 2]
    points = grid(0.08)[0].reshape(-1, 3)
    starts = [np.array([d, p, *center, 0.0]) for d in (7, 11, 18) for p in (0.03, 0.1, 0.18)]
    cam = min(starts, key=lambda c: miss_rate(c, points, masks, yaws, scale, 0.08))
    spread = np.array([3, 0.06, 10, 10, 0.06])
    for step, evals in ((0.08, 90), (0.05, 60)):
        points = grid(step)[0].reshape(-1, 3)
        base = cam
        fit = minimize(lambda q: miss_rate(base + q * spread, points, masks, yaws, scale, step),
                       np.zeros(5), method="Nelder-Mead",
                       options={"maxfev": evals,
                                "initial_simplex": np.vstack([np.zeros(5), np.eye(5)])})
        cam = base + fit.x * spread
        spread = spread * 0.3
    return cam, fit.fun


def build_mesh(masks, yaws, cam, scale, step=0.022):
    lattice, axes = grid(step)
    points = lattice.reshape(-1, 3)
    field = np.full(len(points), 12.0, "f4")
    for mask, yaw in zip(masks, yaws):
        signed = np.clip(nd.distance_transform_edt(mask) - nd.distance_transform_edt(~mask), -12, 12)
        live = np.flatnonzero(field > -12)
        x, y = project(points[live], yaw + cam[4], cam, scale)
        field[live] = np.minimum(field[live], nd.map_coordinates(
            signed.astype("f4"), [y, x], order=1, mode="constant", cval=-12))
    field = nd.gaussian_filter(field.reshape(lattice.shape[:3]), 0.9)
    # 1.5px 바깥에서 자르면 사진의 알파 경계가 실제 윤곽을 결정해 가장자리가 매끈합니다
    vertices, faces, _, _ = marching_cubes(field, -1.5, spacing=(step,) * 3)
    vertices += [axis[0] for axis in axes]
    mesh = max(trimesh.Trimesh(vertices, faces).split(only_watertight=False), key=lambda m: len(m.faces))
    if mesh.volume < 0:
        mesh.invert()
    return trimesh.Trimesh(*fast_simplification.simplify(
        mesh.vertices.astype("f4"), mesh.faces, target_count=FACES))


def find_wheels(frames, degrees, cam, scale, height, bounds):
    """측면 사진에서 휠 림의 원형 경계를 찾아 앞·뒤 휠 중심(z)과 타이어 반지름을 구합니다."""
    angles = np.radians(np.arange(0, 360, 6))
    ground = bounds[0][1]
    found = {1: [], -1: []}
    for target in (90, 270):
        index = int(np.argmin(np.abs((degrees - target + 180) % 360 - 180)))
        img = Image.open(ROOT / "public" / frames[index][0].lstrip("/")).convert("RGBA")
        backdrop = Image.new("RGBA", img.size, (128, 128, 128, 255))
        backdrop.alpha_composite(img)
        luma = nd.gaussian_filter(np.array(backdrop.convert("L").resize((WIDTH, height)), float), 1)
        yaw = -np.radians(degrees[index])
        side_x = (1 if target == 270 else -1) * 0.9 * bounds[1][0]

        def ring(z, y, radius):
            points = np.stack([np.full(len(angles), side_x), y + radius * np.sin(angles),
                               z + radius * np.cos(angles)], -1)
            px, py = project(points, yaw + cam[4], cam, scale)
            return nd.map_coordinates(luma, [py, px], order=1, mode="nearest")

        for nose in (1, -1):
            best = (-1.0, 0.0, 0.0)
            for z in np.arange(1.1, 1.75, 0.025) * nose:
                for tire in np.arange(0.30, 0.42, 0.02):
                    for rim in np.arange(0.60, 0.80, 0.04) * tire:
                        step = ring(z, ground + tire, rim * 0.93) - ring(z, ground + tire, rim * 1.07)
                        # 밝은 림 -> 어두운 타이어 경계가 모든 방향에서 고르게 나타나야 휠입니다
                        score = np.clip(step, -10, 40).mean()
                        if score > best[0]:
                            best = (score, z, tire)
            found[nose].append(best)
    front, rear = (max(found[nose]) for nose in (1, -1))
    return {"frontZ": round(float(front[1]), 3), "rearZ": round(float(rear[1]), 3),
            "radius": round(float(front[2] + rear[2]) / 2, 3)}


def process(job):
    vehicle_id, frames = job
    try:
        masks = np.array([load_mask(src) for src, _ in frames])
        degrees = np.array([deg for _, deg in frames], float)
        yaws = -np.radians(degrees)
        side = masks[int(np.argmin(np.abs(degrees - 270)))]
        columns = np.flatnonzero(side.any(0))
        scale = (columns[-1] - columns[0]) / SIDE_LENGTH_M
        cam, miss = calibrate(masks, yaws, scale)
        if miss > MAX_MISS:
            return vehicle_id, miss, None
        mesh = build_mesh(masks, yaws, cam, scale)
        mesh.export(OUT_DIR / f"{vehicle_id}.glb")
        height = masks.shape[1]
        return vehicle_id, miss, {
            "distance": round(cam[0], 4), "pitch": round(cam[1], 5), "yawOffset": round(cam[4], 5),
            "centerX": round(cam[2] / WIDTH, 5), "centerY": round(cam[3] / height, 5),
            "pixelsPerMeter": round(scale / WIDTH, 6), "aspect": round(WIDTH / height, 5),
            "wheels": find_wheels(frames, degrees, cam, scale, height, mesh.bounds),
        }
    except Exception as error:  # 한 차종 실패가 나머지를 막지 않도록 보고만 합니다
        return vehicle_id, repr(error), None


if __name__ == "__main__":
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    frames = list_frames()
    wanted = sys.argv[1:] or list(frames)
    manifest = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    with Pool(min(4, os.cpu_count() or 1)) as pool:
        for vehicle_id, miss, camera in pool.imap_unordered(process, [(v, frames[v]) for v in wanted]):
            print(vehicle_id, miss, "OK" if camera else "SKIP", flush=True)
            manifest.pop(vehicle_id, None)
            if camera:
                manifest[vehicle_id] = camera
            MANIFEST.write_text(json.dumps(dict(sorted(manifest.items())), indent=2) + "\n")
