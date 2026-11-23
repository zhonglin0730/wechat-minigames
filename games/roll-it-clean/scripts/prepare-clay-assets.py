"""只裁切、缩放、量化与拼版；美术由内置 image_gen 生成。"""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'assets/clay/source'
OUTPUT = ROOT / 'assets/clay/rendered'
OUTPUT.mkdir(parents=True, exist_ok=True)
rows = []

def save(name, image, size, alpha=True):
    if alpha:
        image = image.convert('RGBA')
        # 透明 RGB 不参与轮廓判断，低 alpha 毛发保留；四周留两像素避免采样切边。
        bounds = image.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()
        image = image.crop(bounds)
    image.thumbnail(size, Image.Resampling.LANCZOS)
    if alpha:
        image = image.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        path = OUTPUT / (name + '.png')
        image.save(path, optimize=True)
    else:
        path = OUTPUT / (name + '.webp')
        image.save(path, quality=80, method=6)
    rgba = image.convert('RGBA')
    rows.append({'name': name, 'file': path.name, 'width': image.width, 'height': image.height,
                 'bytes': path.stat().st_size, 'rgbaBytes': image.width * image.height * 4,
                 'scale': '2x' if alpha else '约 2x', 'alpha': alpha})
    return rgba

images = {}
images['background'] = save('background', Image.open(SOURCE / 'background.png'), (720,1280), False)
for name in ['orange','ragdoll','siamese','black']:
    image = Image.open(SOURCE / (name + '.png')).convert('RGBA')
    if name == 'ragdoll':
        # 原图左上角独立的半透明小光斑，与角色不相连。
        ImageDraw.Draw(image).rectangle((0,0,435,60), fill=(0,0,0,0))
    images[name] = save(name,image,(280,190))
images['celebration'] = save('celebration',Image.open(SOURCE / 'celebration.png'),(696,614))
atlas = Image.open(SOURCE / 'ui.png')
cells = {'title':(0,0,740,345),'banner':(740,0,1536,345),'score':(0,345,720,670),
         'button':(720,345,1536,670),'combo':(0,670,740,1024),'pill':(740,670,1536,1024)}
for name,box in cells.items():
    images[name] = save(name,atlas.crop(box),{'title':(460,170),'banner':(664,254),'score':(232,174),
                                          'button':(420,128),'combo':(532,316),'pill':(200,80)}[name])

# 材质原图为六列，分别裁出中间正方形，避免依赖生成工具的输出宽高比。
felt = Image.open(SOURCE/'felt.png').convert('RGB')
tiles = Image.new('RGB',(768,128))
for i in range(6):
    left=round(i*felt.width/6);right=round((i+1)*felt.width/6);side=right-left
    tile=felt.crop((left,(felt.height-side)//2,right,(felt.height+side)//2)).resize((128,128),Image.Resampling.LANCZOS)
    tiles.paste(tile,(i*128,0))
images['felt']=save('felt',tiles,(768,128),False)

(ROOT / 'assets/clay/manifest.json').write_text(json.dumps({'generator':'内置 image_gen','assets':rows,
    'assetBytes':sum(r['bytes'] for r in rows),'decodedRgbaBytes':sum(r['rgbaBytes'] for r in rows)},ensure_ascii=False,indent=2)+'\n')
# 资源阶段交付：透明素材拼在奶油棋盘底上，便于检查边缘。
sheet=Image.new('RGB',(1400,1900),'#f8eddc');draw=ImageDraw.Draw(sheet)
font=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',23)
draw.text((30,20),'卷个干净 · clay 切图资源（生成原图裁切与量化）',font=font,fill='#663d25')
names=list(images)
for i,name in enumerate(names):
    x=25+(i%3)*460;y=75+(i//3)*360
    for yy in range(y,y+300,16):
        for xx in range(x,x+440,16):
            draw.rectangle((xx,yy,xx+15,yy+15),fill='#e9d9c0' if ((xx-x)//16+(yy-y)//16)%2 else '#f5e7d0')
    im=images[name].copy();im.thumbnail((425,292),Image.Resampling.LANCZOS)
    sheet.paste(im,(x+(440-im.width)//2,y+(300-im.height)//2),im)
    row=next(r for r in rows if r['name']==name)
    draw.text((x,y+309),f"{name} · {row['width']}×{row['height']} · {row['bytes']:,} B",font=font,fill='#663d25')
sheet.save(ROOT/'artifacts/clay-assets.png')
print(json.dumps(rows,ensure_ascii=False,indent=2))
