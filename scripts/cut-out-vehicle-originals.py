"""vehicle-originals/<id>.png 의 흰 배경을 지워 public/cars/<id>/studio.png 로 저장한다.

위쪽 절반은 흰 배경과의 밝기 차이로, 그림자가 있는 아래쪽은 분할 모델과 GrabCut 으로 자른다.
바닥 그림자는 원본의 어두운 정도를 반투명으로 옮긴다.

준비: pip install numpy opencv-python-headless onnxruntime
      rembg 의 silueta.onnx 분할 모델 파일
실행: python scripts/cut-out-vehicle-originals.py <silueta.onnx> [차량 id ...]
이후: src/data 의 vehicle-photos.ts(GENERATED_STUDIO_IDS), vehicle-photo-paint.ts,
      vehicle-photo-wheels.json 에 등록하고, make-paint-areas.py 로 색을 입힐 차체 영역을 만든다.

타이어는 바닥 그림자와 밝기가 비슷해 잘려 나갈 수 있다. vehicle-photo-wheels.json 에
바퀴 위치를 넣은 뒤 다시 실행하면 그 위치를 써서 타이어를 살린다. 차의 위치와 크기는 바뀌지 않는다.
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
MODEL = sys.argv[1] if len(sys.argv) > 1 else ''
WHEELS = json.loads((ROOT / 'src/data/vehicle-photo-wheels.json').read_text())
W, H = 1280, 701
SHADOW_COLOR = np.array([38, 21, 14])
# 차 밑이나 바퀴 사이에 흰 배경이 남은 자리 (studio.png 좌표)
LEFTOVERS = {
    'bmw-xm': [(795, 514)],
    'chevrolet-equinox': [(234, 546)],
    'hyundai-santafe-cm': [(269, 532)],
    'kgm-korando-c': [(278, 536)],
    'kgm-korando-sports': [(251, 528)],
    'kgm-korando-turismo': [(246, 536)],
    'kgm-rexton-w': [(268, 521), (288, 523)],
}
# 루프랙 틈처럼 보이지만 지붕이나 창문 몰딩의 흰 반사인 자리 (studio.png 좌표)
REFLECTIONS = {
    'chevrolet-trax-1st': [(534, 123)],
    'kgm-chairman-w': [(896, 177)],
}


def ellipse_kernel(size):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))


def predict_car(session, rgb):
    """차일 확률을 두 번 구한다: 전체에서 차를 찾고, 그 둘레만 잘라 자세히."""

    def predict(image):
        x = cv2.resize(image, (320, 320), interpolation=cv2.INTER_AREA).astype(np.float32)
        x = (x / x.max() - [.485, .456, .406]) / [.229, .224, .225]
        x = x.astype(np.float32).transpose(2, 0, 1)[None]
        y = session.run(None, {session.get_inputs()[0].name: x})[0][0, 0]
        y = (y - y.min()) / (y.max() - y.min())
        return cv2.resize(y, image.shape[1::-1], interpolation=cv2.INTER_CUBIC)

    h, w = rgb.shape[:2]
    ys, xs = np.where(predict(rgb) > .5)
    x0, y0 = max(0, xs.min() - 30), max(0, ys.min() - 30)
    x1, y1 = min(w, xs.max() + 30), min(h, ys.max() + 30)
    probability = np.zeros((h, w), np.float32)
    probability[y0:y1, x0:x1] = predict(rgb[y0:y1, x0:x1])
    return probability


def segment(im, gray, probability):
    h, w = gray.shape
    core = cv2.erode((probability > .8).astype('uint8'), ellipse_kernel(17))
    near = cv2.dilate((probability > .3).astype('uint8'), ellipse_kernel(25))
    saturation = im.max(2).astype(int) - im.min(2)

    # 배경은 테두리에서 이어지는 매끈한 밝은 면
    lum = cv2.GaussianBlur(gray, (3, 3), 0)
    gradient = cv2.morphologyEx(lum, cv2.MORPH_GRADIENT, ellipse_kernel(3))
    smooth = ((gradient < 9) & (lum > 150) & (saturation < 14) & (core == 0)).astype('uint8')
    _, labels = cv2.connectedComponents(smooth, connectivity=4)
    edge = np.unique(np.r_[labels[0], labels[-1], labels[:, 0], labels[:, -1]])
    mask = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
    mask[probability > .5] = cv2.GC_PR_FGD
    mask[core > 0] = cv2.GC_FGD
    mask[near == 0] = cv2.GC_BGD
    mask[np.isin(labels, edge[edge > 0])] = cv2.GC_BGD
    cv2.grabCut(im, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
    fg = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype('uint8')
    fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, ellipse_kernel(3))

    # 그림자가 없는 위쪽은 흰 배경과의 밝기 차이가 곧 경계다
    white = np.median(gray[:60])
    whitish = ((gray > white - 9) & (saturation < 12) & (core == 0)).astype('uint8')
    _, labels = cv2.connectedComponents(whitish, connectivity=4)
    edge = np.unique(np.r_[labels[0], labels[:h // 2, 0], labels[:h // 2, -1]])
    outside = np.isin(labels, edge[edge > 0])
    ys = np.where(fg)[0]
    middle = int(ys.min() + .5 * (ys.max() - ys.min()))
    top = ((~outside) & (near > 0)).astype('uint8')
    fg[:middle] = cv2.morphologyEx(top, cv2.MORPH_OPEN, ellipse_kernel(5))[:middle]

    _, labels, stats, _ = cv2.connectedComponentsWithStats(fg)
    fg = (labels == 1 + stats[1:, 4].argmax()).astype('uint8')
    ys = np.where(fg)[0]
    low = ys.min() + .72 * (ys.max() - ys.min())
    count, labels, stats, _ = cv2.connectedComponentsWithStats(1 - fg, connectivity=4)
    for i in range(1, count):
        x, y, ww, hh, area = stats[i]
        inside = x > 0 and y > 0 and x + ww < w and y + hh < h
        if inside and (y + hh <= low or area < 300):
            fg[labels == i] = 1
    return fg


def open_roof_rails(fg, im, gray, reflections):
    """루프랙과 지붕 사이로 보이는 흰 배경을 뚫는다."""
    ys = np.where(fg)[0]
    height = ys.max() - ys.min()
    bottom = int(ys.min() + .17 * height)
    saturation = im.max(2).astype(int) - im.min(2)
    gap = ((gray > np.median(gray[:60]) - 9) & (saturation < 12) & (fg > 0)).astype('uint8')
    gap[bottom:] = 0
    outline = fg.argmax(0)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(gap, connectivity=4)
    keep = {i for x, y in reflections for i in labels[int(y) - 4:int(y) + 5, int(x) - 4:int(x) + 5].flat}
    for i in range(1, count):
        part = labels == i
        columns = np.where(part.any(0))[0]
        # 틈은 랙 굵기만큼만 윤곽 아래에 있다. 더 아래의 흰 줄은 창문 위 크롬 몰딩이다
        depth = np.median(part.argmax(0)[columns] - outline[columns]) / height
        if stats[i][4] < 40 or stats[i][1] + stats[i][3] >= bottom or depth > .03 or i in keep:
            gap[part] = 0
    fg[cv2.dilate(gap, ellipse_kernel(3)) > 0] = 0


def find_antenna(fg, gray):
    """지붕 위로 솟은 가늘고 어두운 안테나의 불투명도."""
    h, w = gray.shape
    white = float(np.median(gray[:60]))
    ys, xs = np.where(fg)
    zone = np.zeros((h, w), bool)
    zone[:int(ys.min() + .2 * (ys.max() - ys.min())), xs.min():xs.max()] = True
    solid = cv2.morphologyEx(fg, cv2.MORPH_OPEN, ellipse_kernel(9))
    thin = (zone & (solid == 0) & (gray < white - 60)).astype('uint8')
    touching = cv2.dilate(solid, ellipse_kernel(7))
    alpha = np.zeros((h, w), np.float32)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(thin, connectivity=8)
    for i in range(1, count):
        x, y, ww, hh, area = stats[i]
        part = labels == i
        if hh < 12 or area > hh * 9 or not (part & (touching > 0)).any():
            continue
        around = cv2.dilate(part.astype('uint8'), ellipse_kernel(5)) > 0
        alpha[around] = np.clip((white - 8 - gray[around]) / (white - 78), 0, 1)
    return alpha


def refine_tires(fg, gray, wheels, to_original):
    """등록된 바퀴 타원으로 타이어 고무는 살리고 접지면에 붙은 그림자는 떼어 낸다."""
    h, w = gray.shape
    lum = cv2.GaussianBlur(gray, (3, 3), 0)
    for x, y, radius, ratio, tilt, _facing in wheels:
        cx, cy, radius = to_original(x * W, y * W, radius * W)
        rows, cols = slice(int(cy + radius) + 2, h), slice(int(cx - 1.9 * radius), int(cx + 1.3 * radius))
        shadow = np.zeros((h, w), 'uint8')
        shadow[rows, cols] = (fg[rows, cols] > 0) & (lum[rows, cols] > 62)
        _, labels = cv2.connectedComponents(shadow, connectivity=4)
        outer = np.unique(labels[(cv2.dilate(1 - fg, ellipse_kernel(3)) > 0) & (shadow > 0)])
        fg[np.isin(labels, outer[outer > 0])] = 0

        column = np.where(fg[:, int(cx)])[0]
        reach = column.max() - cy
        if not radius * 1.05 < reach < radius * 1.7:
            continue
        tire = np.zeros((h, w), 'uint8')
        box = ((cx, cy), (2 * reach * ratio, 2 * reach), np.degrees(tilt))
        cv2.ellipse(tire, box, 1, -1)
        fg[(tire > 0) & (lum < 90)] = 1


def remove_leftovers(out, points):
    """남은 흰 배경 조각을 둘레의 그림자나 어두운 색으로 메운다."""
    for x, y in points:
        bright = ((out[..., :3].mean(2) > 110) & (out[..., 3] > 150)).astype('uint8')
        _, labels = cv2.connectedComponents(bright, connectivity=4)
        piece = cv2.dilate((labels == labels[y, x]).astype('uint8'), ellipse_kernel(5)) > 0
        around = (cv2.dilate(piece.astype('uint8'), ellipse_kernel(7)) > 0) & ~piece
        outside = around & (out[..., 3] < 150)
        source = outside if outside.sum() > .2 * around.sum() else around
        out[piece] = np.median(out[source], axis=0)


def cut_out(path):
    cv2.setNumThreads(1)
    options = ort.SessionOptions()
    options.intra_op_num_threads = 1
    im = cv2.imread(path)
    gray = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    h, w = gray.shape
    fg = segment(im, gray, predict_car(ort.InferenceSession(MODEL, options), im[..., ::-1]))

    ys, xs = np.where(fg)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    scale = min(.83 * W / (x1 - x0), .74 * H / (y1 - y0))
    left, up = W / 2 - (x0 + x1) / 2 * scale, .876 * H - y1 * scale

    vehicle_id = Path(path).stem
    refine_tires(fg, gray, WHEELS.get(vehicle_id, {}).get('0', []),
                 lambda x, y, r: ((x - left) / scale, (y - up) / scale, r / scale))
    open_roof_rails(fg, im, gray, [((x - left) / scale, (y - up) / scale)
                                   for x, y in REFLECTIONS.get(vehicle_id, [])])
    antenna = find_antenna(fg, gray)

    # 가장자리: 살짝 안쪽으로 들이고 부드럽게, 색은 안쪽 색으로 채움
    alpha = np.clip((cv2.GaussianBlur(fg.astype(np.float32), (0, 0), 1.3) - .5) / .45, 0, 1)
    inner = cv2.erode(fg, ellipse_kernel(5))
    _, nearest = cv2.distanceTransformWithLabels(
        1 - inner, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    iy, ix = np.where(inner > 0)
    palette = np.zeros((nearest.max() + 1, 3), np.float32)
    palette[nearest[iy, ix]] = im[iy, ix]
    color = np.where(inner[..., None] > 0, im, palette[nearest]).astype(np.float32)
    thin = antenna > alpha
    color[thin] = cv2.erode(im, ellipse_kernel(5))[thin]
    alpha = np.maximum(alpha, antenna)

    # 바닥 그림자: 원본의 어두운 정도를 차 아래쪽에만 반투명으로 옮김
    white = np.percentile(gray[:40], 50)
    dark = cv2.GaussianBlur(gray.astype(np.float32), (0, 0), 2)
    shadow = np.clip((white - 6 - dark) / white, 0, 1)
    shadow = np.where(fg > 0, cv2.GaussianBlur(np.where(fg > 0, 0, shadow), (0, 0), 6), shadow)
    filled = fg.any(0)
    lowest = h - 1 - fg[::-1].argmax(0)
    lowest = np.where(filled, lowest, np.interp(np.arange(w), np.where(filled)[0], lowest[filled]))
    rows = np.arange(h)[:, None]
    fade = np.clip((rows - (y1 - (y1 - y0) * .30)) / ((y1 - y0) * .1), 0, 1)
    shadow = np.minimum(shadow * .75, .40) * fade * (rows > lowest[None] - 40)

    total = alpha + (1 - alpha) * shadow
    premultiplied = color * alpha[..., None] + SHADOW_COLOR * ((1 - alpha) * shadow)[..., None]
    layer = np.dstack([premultiplied, total * 255]).astype(np.float32)
    matrix = np.float32([[scale, 0, left], [0, scale, up]])
    layer = cv2.warpAffine(layer, matrix, (W, H),
                           flags=cv2.INTER_AREA if scale < 1 else cv2.INTER_LANCZOS4)
    opacity = np.clip(layer[..., 3:] / 255, 0, 1)
    bgr = np.where(opacity > 0, layer[..., :3] / np.maximum(opacity, 1e-6), 0)
    out = np.dstack([np.clip(bgr, 0, 255), opacity * 255]).round().astype('uint8')
    out[out[..., 3] < 3] = 0
    remove_leftovers(out, LEFTOVERS.get(vehicle_id, []))

    target = ROOT / 'public/cars' / vehicle_id / 'studio.png'
    target.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(target), out, [cv2.IMWRITE_PNG_COMPRESSION, 9])
    return target.relative_to(ROOT)


if __name__ == '__main__':
    if not MODEL:
        sys.exit(__doc__)
    originals = ROOT / 'vehicle-originals'
    files = [str(originals / f'{i}.png') for i in sys.argv[2:]] or sorted(map(str, originals.glob('*.png')))
    with Pool(min(4, os.cpu_count() or 1)) as pool:
        for path in pool.imap(cut_out, files):
            print(path)
