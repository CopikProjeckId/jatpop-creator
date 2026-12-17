# /// script
# requires-python = ">=3.11"
# dependencies = ["proper-pixel-art==2.0.0"]
# ///
"""Offline Jatpop pixel artwork and uniform animation atlas preparation.

uv run --script pixel-art.py image source.png scene.png --width 320 --height 180
uv run --script pixel-art.py atlas hero.source.json hero.png

The second command also writes hero.json. Source-frame paths are relative to
the input manifest. Supply either a list of frames per clip or a sheet:

{"frameWidth":48,"frameHeight":48,"pivotX":24,"pivotY":44,"columns":2,
 "clips":[{"name":"run","fps":10,"loop":true,"frames":["a.png","b.png"]}]}

{"frameWidth":48,"frameHeight":48,"pivotX":24,"pivotY":44,"native":true,
 "sheet":"poses.png","sourceColumns":2,"sourceRows":1,
 "clips":[{"name":"run","fps":10,"loop":true,"start":0,"count":2}]}

Optional colors applies one palette across the sheet. Set pixelWidth to the
observed size of one pixel in a generated source. Use native only for art that
already occupies the exact target grid. Existing files are never overwritten.
"""
import argparse
from array import array
from io import BytesIO
import json
import os
from pathlib import Path
import re
import stat

from PIL import Image

REPARSE_POINT = getattr(stat, "FILE_ATTRIBUTE_REPARSE_POINT", 0x400)


def require(ok, message):
    if not ok:
        raise ValueError(message)


def integer(value, low, high, field):
    require(type(value) is int and low <= value <= high, f"Invalid {field} ({low}..{high})")
    return value


def local(name, suffix, folder=None):
    """Only accept local regular paths. Manifest entries must stay below it."""
    require(isinstance(name, str) and not re.search(r"[\x00-\x1f?*<>|]", name), "Invalid path")
    path = Path(name)
    require(".." not in path.parts and path.suffix.lower() == suffix
            and not name.startswith(("//", "\\\\")) and ":" not in name[len(path.drive):]
            and (not path.drive or re.fullmatch(r"[A-Za-z]:", path.drive) and path.root)
            and not any(re.match(r"^(?:con|aux|prn|nul|com\d|lpt\d)(?:\.|$)", item, re.I)
                        or item.endswith((" ", ".")) for item in path.parts if item != "."),
            f"Expected a local {suffix} path without traversal")
    if folder is not None:
        require(not path.anchor and "\\" not in name and ":" not in name,
                "Manifest files must use relative paths with / separators")
        path = folder / path
    path = path.absolute()
    for part in reversed(path.parents):
        info = part.lstat()
        require(stat.S_ISDIR(info.st_mode) and not getattr(info, "st_file_attributes", 0)
                & REPARSE_POINT, "Linked directories are not allowed")
    return path


def read(path, limit):
    info = path.lstat()
    require(stat.S_ISREG(info.st_mode) and info.st_size <= limit
            and not getattr(info, "st_file_attributes", 0) & REPARSE_POINT,
            "Expected a regular local file within size limits")
    with path.open("rb") as stream:
        require(os.path.samestat(info, os.fstat(stream.fileno())), "File changed during open")
        data = stream.read(limit + 1)
    require(len(data) == info.st_size, "File changed during read")
    return data


def png(path, budget):
    data = read(path, min(budget[0], 16 << 20))
    with Image.open(BytesIO(data), formats=["PNG"]) as image:
        pixels = image.width * image.height
        require(image.n_frames == 1 and max(image.size) <= 4096
                and pixels <= budget[1], "Supply a still PNG within the input budget")
        budget[0] -= len(data)
        budget[1] -= pixels
        return image.convert("RGBA")


def target(width, height):
    for dimension in (width, height):
        integer(dimension, 1, 1920, "output dimension")
    require(width * height <= 1920 * 1080, "Result exceeds 2,073,600 pixels")
    return width, height


class SheetFrames:
    """Crop on demand so large native sheets do not retain an image per pose."""
    def __init__(self, sheet, indices, columns, width, height):
        self.sheet, self.indices, self.columns = sheet, indices, columns
        self.width, self.height = width, height

    def __len__(self):
        return len(self.indices)

    def __getitem__(self, index):
        row, col = divmod(self.indices[index], self.columns)
        x, y = col * self.width, row * self.height
        return self.sheet.crop((x, y, x + self.width, y + self.height))


def recover(frames, size, native, pixel_width):
    """Fit one mesh and reuse it for every aligned pose, including blank cells."""
    source_size = frames[0].size
    require(type(native) is bool and (isinstance(frames, SheetFrames)
            or all(f.size == source_size for f in frames)),
            "All poses need the same canvas size and native must be boolean")
    if native:
        require(pixel_width is None and (not size or source_size == size),
                "Native pixels require the exact output dimensions and no pixelWidth")
        yield from frames
        return
    from proper_pixel_art import PixelateConfig, pixelate
    from proper_pixel_art.image import build_cell_map, downsample
    from proper_pixel_art.utils import scale_img

    w, h = source_size
    require(min(w, h) >= 8 and w*h <= 4_194_304, "Invalid source size for pixel recovery")
    if pixel_width is not None:
        integer(pixel_width, 1, min(w, h), "pixelWidth")
    cfg = PixelateConfig(pixel_width=pixel_width, initial_upscale_factor=2 if w*h <= 524288 else 1)
    if len(frames) > 1:
        # A per-frame color merger would introduce palette flicker.
        cfg.colors.dominant.merge_distance = 0
    best, sample = max(enumerate(frames), key=lambda item: item[1].convert("L").entropy())
    fit = pixelate(sample, config=cfg)
    require(min(fit.image.size) > 1, "No reliable pixel grid. Specify pixelWidth or use native dot art")
    scale = fit.upscale_factor
    cells = None
    for index, frame in enumerate(frames):
        if index == best:
            result = fit.image
        else:
            if cells is None:
                cells = build_cell_map(fit.mesh, (h * scale, w * scale))
            result = downsample(scale_img(frame, scale), fit.mesh, skip_quantization=True,
                                color_config=cfg.colors, cell_map=cells)
        if size and result.size != size:
            result = result.resize(size, Image.Resampling.NEAREST)
        yield result


def write_result(path, image, colors, atlas=None):
    target(*image.size)
    if colors is not None:
        integer(colors, 2, 256, "colors")
        # Quantize once, without dithering. Keep alpha independent of RGB.
        alpha = image.getchannel("A")
        image = image.convert("RGB").quantize(colors, dither=Image.Dither.NONE).convert("RGBA")
        image.putalpha(alpha)
    # Reconstruct from raw pixels so source paths, profiles and prompts never
    # enter the uploaded PNG.
    data = BytesIO()
    Image.frombytes("RGBA", image.size, image.tobytes()).save(data, "PNG", compress_level=9)
    require(data.tell() <= 4 << 20, "PNG exceeds 4 MiB. Reduce the dimensions or palette")
    created = []
    try:
        with path.open("xb") as output:
            created.append(path)
            output.write(data.getvalue())
        if atlas:
            sidecar = path.with_suffix(".json")
            with sidecar.open("x", encoding="utf-8") as output:
                created.append(sidecar)
                json.dump(atlas, output, separators=(",", ":"))
    except BaseException:
        for file in created:
            file.unlink(missing_ok=True)
        raise
    print(json.dumps({"width": image.width, "height": image.height, "bytes": data.tell(),
                      **({"atlas": atlas} if atlas else {})}, separators=(",", ":")))


def build_atlas(path, output, budget):
    spec = json.loads(read(path, 128 << 10).decode("utf-8-sig"))
    allowed = {"frameWidth", "frameHeight", "pivotX", "pivotY", "native", "pixelWidth",
               "columns", "colors", "clips", "sheet", "sourceColumns", "sourceRows"}
    require(isinstance(spec, dict) and set(spec) <= allowed, "Unexpected source manifest fields")
    clips = spec["clips"]
    require(isinstance(clips, list) and clips, "Expected animation clips")
    width, height = target(spec["frameWidth"], spec["frameHeight"])
    capacity = 1920 * 1080 // (width * height)
    meta = {"version": 1, "frameWidth": width, "frameHeight": height,
            "pivotX": integer(spec["pivotX"], 0, width, "pivotX"),
            "pivotY": integer(spec["pivotY"], 0, height, "pivotY"), "clips": []}
    grid = "sheet" in spec
    if grid:
        cols = integer(spec["sourceColumns"], 1, 4096, "sourceColumns")
        rows = integer(spec["sourceRows"], 1, 4096, "sourceRows")
    else:
        require("sourceColumns" not in spec and "sourceRows" not in spec, "Missing sheet")
    fields = {"name", "fps", "loop"} | ({"start", "count"} if grid else {"frames"})
    names, sources = set(), array("I") if grid else []
    for clip in clips:
        require(isinstance(clip, dict) and set(clip) == fields, "Invalid clip fields")
        name = clip["name"]
        require(isinstance(name, str) and re.fullmatch(r"[a-z][a-z0-9_]{0,31}", name)
                and not re.search(r"^(?:constructor|prototype)$|(?:9bx_|hf_)[a-z0-9_]{16,}", name)
                and name not in names, "Invalid or duplicate clip name")
        names.add(name)
        integer(clip["fps"], 1, 60, "fps")
        require(type(clip["loop"]) is bool, "Expected a boolean loop")
        if grid:
            count = integer(clip["count"], 1, capacity, "count")
            start = integer(clip["start"], 0, cols * rows - count, "start")
            items = range(start, start + count)
        else:
            items = clip["frames"]
            require(isinstance(items, list) and items, "Invalid frame list")
        require(len(sources) + len(items) <= capacity, "Animation will not fit in one Studio PNG")
        meta["clips"].append({"name": name, "start": len(sources), "count": len(items),
                              "fps": clip["fps"], "loop": clip["loop"]})
        sources.extend(items)
    total = len(sources)
    # Default to a compact, near-square texture without ever downscaling poses.
    choices = [n for n in range(1, min(1920 // width, total) + 1)
               if (total + n - 1) // n * height <= 1920
               and n * width * ((total + n - 1) // n) * height <= 1920 * 1080]
    require(choices, "Animation will not fit in one Studio PNG")
    columns = spec.get("columns", min(choices, key=lambda n: abs(n*width - ((total+n-1)//n)*height)))
    integer(columns, 1, 1920 // width, "columns")
    output_size = target(columns * width, ((total + columns - 1) // columns) * height)
    if grid:
        sheet = png(local(spec["sheet"], ".png", path.parent), budget)
        require(sheet.width % cols == sheet.height % rows == 0, "Uneven source sheet")
        w, h = sheet.width // cols, sheet.height // rows
        require(total * w * h <= 32 * 1024 * 1024, "Too many source pixels")
        frames = SheetFrames(sheet, sources, cols, w, h)
    else:
        frames = [png(local(name, ".png", path.parent), budget) for name in sources]
    atlas = Image.new("RGBA", output_size)
    poses = recover(frames, (width, height), spec.get("native", False), spec.get("pixelWidth"))
    for index, frame in enumerate(poses):
        atlas.paste(frame, (index % columns * width, index // columns * height))
    write_result(output, atlas, spec.get("colors"), meta)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    still = commands.add_parser("image", help="recover a single dot-art PNG")
    still.add_argument("input")
    still.add_argument("output")
    still.add_argument("--native", action="store_true")
    for flag in ("width", "height", "colors", "pixel-width"):
        still.add_argument("--" + flag, type=int)
    atlas = commands.add_parser("atlas", help="combine aligned animation frames into a PNG and JSON")
    atlas.add_argument("input")
    atlas.add_argument("output")
    args = parser.parse_args()
    output = local(args.output, ".png")
    require(not output.exists(), "Output already exists")
    budget = [64 << 20, 32 * 1024 * 1024]
    if args.command == "image":
        size = target(args.width, args.height) if args.width is not None or args.height is not None else None
        frame = png(local(args.input, ".png"), budget)
        image = next(recover([frame], size, args.native, args.pixel_width))
        write_result(output, image, args.colors)
    else:
        require(not output.with_suffix(".json").exists(), "Atlas sidecar already exists")
        build_atlas(local(args.input, ".json"), output, budget)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, TypeError, RecursionError, Image.DecompressionBombError) as exc:
        raise SystemExit(f"Pixel art preparation failed: {exc}") from None
