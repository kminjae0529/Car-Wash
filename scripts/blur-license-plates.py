"""차량 사진(public/cars)에 보이는 차량번호를 흐리게 만든다.

번호의 네 모서리는 src/data/vehicle-photo-plates.json 에 있다. 앱도 이 좌표를 보고 번호판에는 차체 색을 입히지 않는다.
번호를 가로로 글자 높이보다 넓게 섞으므로 글자마다의 모양이 남지 않고, 사진을 선명하게 되돌려도 번호를 읽을 수 없다.

준비: pip install numpy opencv-python-headless
실행: python scripts/blur-license-plates.py [--preview <폴더>] [파일 ...]

이미 흐린 번호판은 건너뛴다. 새 사진에 번호가 보이면 vehicle-photo-plates.json 에 좌표를 넣고 실행한다.
좌표는 번호판을 정면에서 볼 때의 왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래 순서다.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
CARS = ROOT / 'public/cars'
PLATES = json.loads((ROOT / 'src/data/vehicle-photo-plates.json').read_text())
ZOOM = 4
SPREAD_X, SPREAD_Y = 1.2, .22


def flatten(image, corners):
    """비스듬한 번호판을 정면에서 본 모양으로 편다. 되돌릴 때 쓸 변환도 함께 준다."""
    corners = np.array(corners, np.float32)
    top, right, bottom, left = (np.linalg.norm(corners[i] - corners[i - 1]) for i in (1, 2, 3, 0))
    width, height = round((top + bottom) / 2 * ZOOM), round((left + right) / 2 * ZOOM)
    front = np.array([[0, 0], [width, 0], [width, height], [0, height]], np.float32)
    matrix = cv2.getPerspectiveTransform(corners, front)
    return cv2.warpPerspective(image, matrix, (width, height), flags=cv2.INTER_CUBIC,
                               borderMode=cv2.BORDER_REPLICATE), matrix


def detail(image, corners):
    """가로로 얼마나 자주, 얼마나 크게 밝기가 바뀌는지. 글자가 보이면 크고, 흐리면 0에 가깝다."""
    gray = cv2.cvtColor(flatten(image, corners)[0], cv2.COLOR_BGR2GRAY).astype(np.float32)
    middle = gray[int(gray.shape[0] * .25):int(gray.shape[0] * .75)]
    return float(np.abs(middle[:, ZOOM:] - middle[:, :-ZOOM]).mean())


def blur(image, corners):
    front, matrix = flatten(image, corners)
    height = front.shape[0]
    front = cv2.GaussianBlur(front.astype(np.float32), (0, 0), sigmaX=height * SPREAD_X, sigmaY=height * SPREAD_Y,
                             borderType=cv2.BORDER_REFLECT)
    size = (image.shape[1], image.shape[0])
    back = cv2.warpPerspective(front, matrix, size, flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                               borderMode=cv2.BORDER_REPLICATE)
    area = np.zeros((size[1] * ZOOM, size[0] * ZOOM), np.uint8)
    cv2.fillConvexPoly(area, np.round(np.array(corners) * ZOOM).astype(np.int32), 255)
    area = cv2.GaussianBlur(cv2.resize(area, size, interpolation=cv2.INTER_AREA), (0, 0), .6)[..., None] / 255
    return np.clip(image * (1 - area) + back * area + .5, 0, 255).astype(np.uint8)


def main(arguments):
    preview = None
    if '--preview' in arguments:
        at = arguments.index('--preview')
        preview = Path(arguments[at + 1])
        preview.mkdir(parents=True, exist_ok=True)
        del arguments[at:at + 2]
    for name in arguments or PLATES:
        picture = cv2.imread(str(CARS / name), cv2.IMREAD_UNCHANGED)
        color = picture[..., :3]
        sharp = [corners for corners in PLATES[name] if detail(color, corners) >= 1.5]
        if not sharp:
            continue
        before = color.copy()
        for corners in sharp:
            color[...] = blur(color, corners)
        if preview:
            points = np.concatenate(PLATES[name])
            (x0, y0), (x1, y1) = np.maximum(points.min(0) - 14, 0).astype(int), (points.max(0) + 14).astype(int)
            pair = [cv2.resize(p[y0:y1, x0:x1], None, fx=5, fy=5, interpolation=cv2.INTER_CUBIC) for p in (before, color)]
            cv2.imwrite(str(preview / name.replace('/', '-')), np.vstack(pair))
        else:
            cv2.imwrite(str(CARS / name), picture, [cv2.IMWRITE_PNG_COMPRESSION, 9])
        print(f'{name}: {len(sharp)}곳')


if __name__ == '__main__':
    main(sys.argv[1:])
