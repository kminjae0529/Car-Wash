"""Enlarge the 640px vehicle photos in public/cars 2x with Real-ESRGAN (runs on CPU).

    pip install onnxruntime onnx numpy pillow
    curl -LO https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesr-general-x4v3.pth
    python scripts/upscale-car-photos.py realesr-general-x4v3.pth [photo.png ...]

Without photos, every 640px PNG that has no .webp next to it is converted. The PNG
originals are kept. Real-ESRGAN is BSD-3-Clause.
"""
import collections
import glob
import pickle
import sys
import zipfile

import numpy as np
import onnx
import onnxruntime as ort
from onnx import TensorProto, helper, numpy_helper
from PIL import Image

SCALE = 2


def read_weights(path):
    """Reads the checkpoint without torch, allowing only the types it needs."""
    archive = zipfile.ZipFile(path)

    class FloatStorage:
        pass

    def rebuild(storage, offset, size, *_):
        data = np.frombuffer(archive.read(f"archive/data/{storage}"), np.float32)
        return data[offset : offset + int(np.prod(size))].reshape(size).copy()

    class Unpickler(pickle.Unpickler):
        def find_class(self, module, name):
            allowed = {
                "_rebuild_tensor_v2": rebuild,
                "OrderedDict": collections.OrderedDict,
                "FloatStorage": FloatStorage,
            }
            if name not in allowed:
                raise pickle.UnpicklingError(f"unexpected {module}.{name}")
            return allowed[name]

        def persistent_load(self, pid):
            return pid[2]

    state = Unpickler(archive.open("archive/data.pkl")).load()
    return state.get("params", state)


def build_session(weights):
    """SRVGGNetCompact: conv/PReLU stack, pixel shuffle, plus the nearest-upscaled input."""
    nodes, constants, current = [], [], "x"
    for k in sorted({int(name.split(".")[1]) for name in weights}):
        weight, out = weights[f"body.{k}.weight"], f"o{k}"
        if weight.ndim == 4:
            constants.append(numpy_helper.from_array(weight, f"w{k}"))
            constants.append(numpy_helper.from_array(weights[f"body.{k}.bias"], f"b{k}"))
            nodes.append(helper.make_node("Conv", [current, f"w{k}", f"b{k}"], [out], pads=[1] * 4))
        else:
            constants.append(numpy_helper.from_array(weight.reshape(-1, 1, 1), f"w{k}"))
            nodes.append(helper.make_node("PRelu", [current, f"w{k}"], [out]))
        current = out
    constants.append(numpy_helper.from_array(np.array([1, 1, 4, 4], np.float32), "scale"))
    nodes += [
        helper.make_node("DepthToSpace", [current], ["detail"], blocksize=4, mode="CRD"),
        helper.make_node(
            "Resize", ["x", "", "scale"], ["base"], mode="nearest",
            nearest_mode="floor", coordinate_transformation_mode="asymmetric",
        ),
        helper.make_node("Add", ["detail", "base"], ["y"]),
    ]
    info = lambda name: helper.make_tensor_value_info(name, TensorProto.FLOAT, [1, 3, None, None])
    graph = helper.make_graph(nodes, "srvgg", [info("x")], [info("y")], constants)
    model = helper.make_model(graph, opset_imports=[helper.make_opsetid("", 16)], ir_version=8)
    return ort.InferenceSession(model.SerializeToString())


def neighbours(a):
    return sum(np.roll(a, step, axis) for step in (1, -1) for axis in (0, 1))


def upscale(session, source):
    image = Image.open(source).convert("RGBA")
    pixels = np.asarray(image).astype(np.float32) / 255
    known = (pixels[..., 3:] > 0.02).astype(np.float32)
    rgb = pixels[..., :3] * known
    # Bleed colors outward so the resampled silhouette has no dark halo
    for _ in range(12):
        total, count = neighbours(rgb), neighbours(known)
        fill = (known == 0) & (count > 0)
        rgb = np.where(fill, total / np.maximum(count, 1), rgb)
        known = np.where(fill, 1, known)
    y = session.run(None, {"x": rgb.astype(np.float32).transpose(2, 0, 1)[None]})[0][0]
    size = (image.width * SCALE, image.height * SCALE)
    out = Image.fromarray((np.clip(y.transpose(1, 2, 0), 0, 1) * 255).round().astype(np.uint8))
    out = out.resize(size, Image.LANCZOS)
    out.putalpha(image.getchannel("A").resize(size, Image.BICUBIC))
    out.save(source[: -len(".png")] + ".webp", quality=88, alpha_quality=95, method=5)


if __name__ == "__main__":
    model = build_session(read_weights(sys.argv[1]))
    photos = sys.argv[2:] or [
        p
        for p in sorted(glob.glob("public/cars/**/*.png", recursive=True))
        if Image.open(p).width == 640 and not glob.glob(p[: -len(".png")] + ".webp")
    ]
    for photo in photos:
        upscale(model, photo)
        print(photo)
