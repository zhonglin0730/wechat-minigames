from pathlib import Path
import hashlib
import json
from PIL import Image
# Reproduce the pre-LTC-001 v2 crop without overwriting production art.
root = Path(__file__).resolve().parents[2]
items = []
for name, key in [("cats-paper-cut.webp", "cats"), ("materials.webp", "materials")]:
    path = root / "public" / "assets" / "paper" / name
    source = root.parent / "roll-it-clean" / "public" / "assets" / "paper" / name
    data = path.read_bytes()
    assert data == source.read_bytes(), name + " differs from the copied production source"
    with Image.open(path) as image:
        items.append({
            "key": key, "file": name, "width": image.width, "height": image.height,
            "hasAlpha": "A" in image.getbands(), "bytes": len(data),
            "sha256": hashlib.sha256(data).hexdigest(),
            "source": "../roll-it-clean/public/assets/paper/" + name,
            "usage": "independent local copy; existing production art",
        })
source = root / "public/assets/paper/cats-paper-cut.webp"
source_hash = hashlib.sha256(source.read_bytes()).hexdigest()
heads = root / "artifacts/bootstrap/legacy-cat-heads-paper-cut.webp"
# Different head poses need individual crops to keep the ears and eye line.
crops = [
    (83, 90, 294, 267), (86, 0, 245, 251), (29, 123, 258, 250), (14, 105, 248, 231),
    (104, 0, 258, 245), (114, 0, 195, 204), (67, 0, 233, 222), (7, 105, 237, 240),
]
# These corners catch a detached sliver of tail in the full-body drawing.
tail_corners = {0: (0, 0, 66, 54), 1: (0, 203, 59, 251), 5: (0, 164, 62, 204)}
with Image.open(source) as master:
    assert master.mode == "RGBA" and master.size == (1536, 768)
    atlas = Image.new("RGBA", (512, 256))
    for index, (x, y, width, height) in enumerate(crops):
        assert x + width <= 384 and y + height <= 384
        col, row = index % 4, index // 4
        x, y = col * 384 + x, row * 384 + y
        portrait = master.crop((x, y, x + width, y + height))
        if index in tail_corners:
            portrait.paste((0, 0, 0, 0), tail_corners[index])
        portrait.thumbnail((112, 112), Image.Resampling.LANCZOS)
        atlas.paste(portrait, (col * 128 + (128 - portrait.width)//2, row * 128 + (128 - portrait.height)//2))
    atlas.save(heads, quality=92, method=6)
data = heads.read_bytes()
items.append({
    "key": "heads", "file": heads.name, "width": 512, "height": 256, "hasAlpha": True,
    "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(),
    "source": source.relative_to(root).as_posix(), "sourceSha256": source_hash,
    "usage": "棋子与寻访头像；从系列全身纸艺原画逐猫取景，四列两行",
})
out = root / "artifacts/bootstrap/legacy-asset-manifest.json"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps({"version": 1, "game": "link-the-cats", "assets": items},
    ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({"assets": len(items), "bytes": sum(i["bytes"] for i in items),
    "rgbaDecodeBytesEstimate": sum(i["width"]*i["height"]*4 for i in items)}))

