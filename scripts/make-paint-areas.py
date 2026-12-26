"""AI 이미지(public/cars/<id>/studio.png)에서 색을 입힐 차체만 흰색으로 남긴 paint-area.png 를 만든다.

은색 차는 유리 반사·전조등·번호판·휠이 차체만큼 밝아 밝기로는 가려낼 수 없다. 그래서 부위의
좌표를 분할 모델에 알려 주고, 찾은 부위를 뺀 나머지 밝은 곳을 차체로 본다.

준비: pip install numpy opencv-python-headless onnxruntime
      MobileSAM 을 ONNX 로 바꾼 파일 3개 (Apache-2.0). npm pack liyu_sam@1.0.0 을 풀면
      package/sam 폴더에 있다. 그 안의 자바스크립트는 쓰지 않는다.
실행: python scripts/make-paint-areas.py <모델 폴더> [--preview <폴더>] [차량 id ...]

새 차는 바퀴 위치를 vehicle-photo-wheels.json 에, 부위 좌표를 paint-area-parts.json 에 먼저 넣고,
--preview 로 만든 그림(차체는 빨강, 좌표는 점)을 눈으로 확인한다.

paint-area-parts.json 의 좌표는 studio.png 의 픽셀이다.
  [x, y]                부위 안의 점      [x, y, 0]             부위가 아닌 점
  [x, y, 2], [x, y, 3]  부위를 두른 상자의 왼쪽 위와 오른쪽 아래
  {"poly": [[x, y] …]}  모델이 못 찾는 부위의 다각형
  mirror                차체색인 사이드미러. 유리 앞에 있어도 칠한다
  mirror-lamp           사이드미러에 붙은 방향지시등. 미러 안이어도 칠하지 않는다
  window-*              옆창. 창과 창 사이의 검은 기둥도 함께 뺀다
  window-outline        옆창 둘레의 다각형. 그 안에서는 아주 밝은 곳만 칠한다
  pillar-points         기둥이 옆창보다 바깥에 있을 때 그 위치
  brightness            차체로 보기 시작하는 밝기와 확실히 차체인 밝기 (0~1)
  window-brightness     옆창 둘레에서 쓰는 brightness
"""
import json
import os
import sys
from multiprocessing import Pool
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort

ROOT = Path(__file__).resolve().parent.parent
CARS = ROOT / 'public/cars'
PARTS = json.loads((ROOT / 'scripts/paint-area-parts.json').read_text())
WHEELS = json.loads((ROOT / 'src/data/vehicle-photo-wheels.json').read_text())
SETTINGS = {'pillar-points', 'brightness', 'window-brightness'}
UPPER = ('windshield', 'window', 'roof-rail', 'vent', 'mirror')
FAR = ('headlight-far', 'taillight', 'fog-lamp-far')
MODELS = {}


def load_models(folder):
    options = ort.SessionOptions()
    options.intra_op_num_threads = 1
    cv2.setNumThreads(1)
    for name, file in [('encoder', 'mobile_sam_image_encoder'), ('many', 'sam_mask_decoder_multi'),
                       ('one', 'sam_mask_decoder_single')]:
        MODELS[name] = ort.InferenceSession(str(Path(folder) / f'{file}.onnx'), options,
                                            providers=['CPUExecutionProvider'])


def smooth(low, high, value):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def soften(mask):
    return cv2.GaussianBlur(mask.astype(np.float32), (0, 0), .7)


def grow(mask, size):
    return cv2.dilate(mask, np.ones((size, size), np.uint8))


class Crop:
    """그림의 한 부분을 크게 보고, 그림 좌표의 점으로 부위를 찾는다."""

    def __init__(self, rgb, box):
        self.left, self.top, right, bottom = box
        part = rgb[self.top:bottom, self.left:right]
        self.shape = part.shape[:2]
        h, w = self.shape
        scale = 1024 / max(h, w)
        self.size = (round(w * scale), round(h * scale))
        resized = cv2.resize(part, self.size, interpolation=cv2.INTER_CUBIC if scale > 1 else cv2.INTER_AREA)
        self.embedding = MODELS['encoder'].run(None, {'input_image': resized.astype(np.float32)})[0]

    def predict(self, points, previous=None):
        h, w = self.shape
        points = np.array(points, np.float32)
        xy = (points[:, :2] - [self.left, self.top]) * [self.size[0] / w, self.size[1] / h]
        labels = points[:, 2]
        if not (labels >= 2).any():
            xy, labels = np.vstack([xy, [0, 0]]), np.append(labels, -1)
        hint = np.zeros((256, 256), np.float32) if previous is None else previous
        masks, scores, low = MODELS['many' if previous is None else 'one'].run(None, {
            'image_embeddings': self.embedding,
            'point_coords': xy[None].astype(np.float32),
            'point_labels': labels[None].astype(np.float32),
            'mask_input': hint[None, None].astype(np.float32),
            'has_mask_input': np.array([previous is not None], np.float32),
            'orig_im_size': np.array(self.shape, np.float32),
        })
        return masks[0], scores[0], low[0]

    def find(self, points, choose):
        """후보 넷 가운데 `choose` 가 고른 것을 한 번 더 다듬는다."""
        masks, scores, low = self.predict(points)
        return self.predict(points, low[choose(masks, scores)])[0][0] > 0


def find_part(name, points, crop, top, shape):
    h, w = shape
    prompts = [(x, y, *(rest or [1])) for x, y, *rest in points]
    xs, ys = [p[0] for p in prompts], [p[1] for p in prompts]
    has_box = any(label > 1 for *_, label in prompts)
    if name.startswith(FAR) and has_box:
        x, y = int(xs[0]), int(ys[0])
        box = (max(0, x - 90), max(0, y - 70), x + 90, y + 70)
    elif name.startswith(UPPER) and max(ys) < 335:
        box = (300, max(0, top - 10), 1150, 340)
    elif max(xs) < 680 and min(ys) > 275:
        box = (90, 270, 690, 560)
    else:
        x, y = (min(xs) + max(xs)) // 2, (min(ys) + max(ys)) // 2
        reach_x, reach_y = max(150, max(xs) - min(xs)), max(110, max(ys) - min(ys))
        box = (max(0, x - reach_x), max(0, y - reach_y), min(w, x + reach_x), min(h, y + reach_y))
    view = crop(box)
    limit = .45 if name == 'windshield' else .05 if name in ('mirror', 'emblem') else .3

    def choose(masks, scores):
        small = [i for i in range(4) if (masks[i] > 0).mean() < limit]
        exact = [i for i in small if all(
            (masks[i][int(y - view.top), int(x - view.left)] > 0) == (label > 0) for x, y, label in prompts)]
        return max(exact or small or [int(np.argmin([(m > 0).mean() for m in masks]))], key=lambda i: scores[i])

    found = place(view.find(prompts, choose), view, shape)
    # 부위와 떨어진 곳에 찍힌 점 몇 개는 버린다
    _, labels, stats, _ = cv2.connectedComponentsWithStats(found, connectivity=8)
    found[(stats[:, cv2.CC_STAT_AREA] < 40)[labels]] = 0
    return found


def find_wheel(wheel, rgb, width):
    x, y, radius = (value * width for value in wheel[:3])
    ratio = wheel[3]
    reach = radius * 1.75
    h, w = rgb.shape[:2]
    view = Crop(rgb, (int(max(0, x - reach)), int(max(0, y - reach)), int(min(w, x + reach)), int(min(h, y + reach))))
    prompts = [(x, y, 1), (x + radius * ratio * .6, y, 1), (x - radius * ratio * .6, y, 1),
               (x, y + radius * 1.12, 1), (x, y - radius * 1.1, 1)]
    rim = np.pi * radius * radius * ratio

    def choose(masks, scores):
        # 림만이 아니라 타이어까지 담은 후보
        whole = [i for i in range(4) if rim * .9 < (masks[i] > 0).sum() < rim * 2.4]
        return max(whole or [int(np.argmax(scores))], key=lambda i: (masks[i] > 0).sum())

    return place(view.find(prompts, choose), view, (h, w))


def place(mask, view, shape):
    whole = np.zeros(shape, np.uint8)
    whole[view.top:view.top + view.shape[0], view.left:view.left + view.shape[1]] = mask
    return whole


def fill_polygon(points, shape):
    h, w = shape
    large = np.zeros((h * 4, w * 4), np.uint8)
    cv2.fillPoly(large, [np.int32(np.array(points) * 4)], 255)
    return (cv2.resize(large, (w, h), interpolation=cv2.INTER_AREA) > 127).astype(np.uint8)


def find_parts(vehicle_id, rgb, alpha):
    shape = alpha.shape
    top = int(np.where(alpha > 200)[0].min())
    crops = {}

    def crop(box):
        if box not in crops:
            crops[box] = Crop(rgb, box)
        return crops[box]

    parts = {}
    for name, points in PARTS[vehicle_id].items():
        if name in SETTINGS:
            continue
        parts[name] = fill_polygon(points['poly'], shape) if isinstance(points, dict) \
            else find_part(name, points, crop, top, shape)
    for index, wheel in enumerate(WHEELS[vehicle_id]['0']):
        parts[f'wheel-{index}'] = find_wheel(wheel, rgb, shape[1])
    return parts


def make_area(vehicle_id, rgb, alpha, parts):
    settings = PARTS[vehicle_id]
    shape = alpha.shape
    light = (rgb @ np.array([.299, .587, .114], np.float32)) / 255
    brightest, darkest = rgb.max(2), rgb.min(2)
    saturation = (brightest - darkest) / np.maximum(brightest, 1)

    mirror = np.zeros(shape, np.uint8)
    if 'mirror' in parts:
        # 미러 덮개는 구멍 없는 한 덩어리다
        closed = cv2.morphologyEx(parts['mirror'], cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
        outline, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        cv2.drawContours(mirror, outline, -1, 1, -1)
    if 'mirror-lamp' in parts:
        mirror[parts['mirror-lamp'] > 0] = 0
    around_mirror = grow(mirror, 3) > 0

    # 부위 둘레 1픽셀까지: 고무 패킹과 틈도 차체가 아니다
    excluded = np.zeros(shape, np.float32)
    for name, mask in parts.items():
        if name not in ('mirror', 'window-outline'):
            excluded = np.maximum(excluded, soften(grow(mask, 3)))

    # 옆창을 모두 두른 영역. 안쪽의 검은 기둥은 빼고, 가장자리는 아주 밝은 곳만 차체로 본다
    ys, xs = np.where(np.maximum.reduce([m for n, m in parts.items() if n.startswith('window')]) > 0)
    corners = np.vstack([np.stack([xs, ys], 1), *([settings['pillar-points']] if 'pillar-points' in settings else [])])
    cabin = np.zeros(shape, np.uint8)
    cv2.fillConvexPoly(cabin, cv2.convexHull(corners.astype(np.int32)), 1)
    pillars = cv2.erode(cabin, np.ones((9, 9), np.uint8))
    pillars[around_mirror] = 0
    excluded = np.maximum(excluded, soften(pillars))
    cabin = grow(cabin, 7)
    cabin[around_mirror] = 0
    edge = soften(cabin)
    bright = (smooth(*settings.get('brightness', [.2, .33]), light) * (1 - edge)
              + smooth(*settings.get('window-brightness', [.4, .54]), light) * edge)

    colored = smooth(.2, .34, saturation) * smooth(18, 34, brightest - darkest)
    area = smooth(150, 240, alpha) * (1 - excluded * (1 - soften(mirror))) * bright * (1 - colored)
    # 차체와 떨어진 부스러기: 그릴 안의 반사, 차 밑으로 보이는 반대편 휠
    _, labels, stats, _ = cv2.connectedComponentsWithStats((area > .12).astype(np.uint8), connectivity=8)
    crumbs = stats[:, cv2.CC_STAT_AREA] < 220
    crumbs[0] = False
    area[crumbs[labels]] = 0
    return area


def run(job):
    vehicle_id, preview = job
    image = cv2.imread(str(CARS / vehicle_id / 'studio.png'), cv2.IMREAD_UNCHANGED)
    alpha = image[..., 3].astype(np.float32)
    color = image[..., 2::-1].astype(np.float32)
    opacity = alpha[..., None] / 255
    on_white = (color * opacity + 255 * (1 - opacity)).astype(np.uint8)
    parts = find_parts(vehicle_id, on_white, alpha)
    area = make_area(vehicle_id, color, alpha, parts)
    target = CARS / vehicle_id / 'paint-area.png'
    cv2.imwrite(str(target), (area * 255).round().astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 9])
    if preview:
        light = on_white.mean(2, keepdims=True)
        shown = on_white * (1 - area[..., None]) + light * np.array([.85, .1, .12]) * area[..., None]
        shown = shown[..., ::-1].astype(np.uint8).copy()
        for name, points in PARTS[vehicle_id].items():
            for x, y, *rest in points if isinstance(points, list) and name not in SETTINGS else []:
                cv2.circle(shown, (int(x), int(y)), 3, (0, 0, 255) if rest == [0] else (255, 160, 0), -1)
        cv2.imwrite(str(Path(preview) / f'{vehicle_id}.png'), shown)
    return f'{target.relative_to(ROOT)} 차체 {(area > .5).sum() / (alpha > 200).sum():.0%}'


if __name__ == '__main__':
    arguments = sys.argv[1:]
    if not arguments:
        sys.exit(__doc__)
    folder = arguments.pop(0)
    preview_folder = None
    if '--preview' in arguments:
        at = arguments.index('--preview')
        preview_folder = arguments[at + 1]
        del arguments[at:at + 2]
        os.makedirs(preview_folder, exist_ok=True)
    jobs = [(vehicle_id, preview_folder) for vehicle_id in arguments or sorted(PARTS)]
    with Pool(min(4, os.cpu_count() or 1), load_models, (folder,)) as pool:
        for line in pool.imap(run, jobs):
            print(line, flush=True)
