"""复用已确认图稿，只裁切、缩小和编码；不重绘，不覆盖原图。"""
from pathlib import Path
from PIL import Image
import json, hashlib

root=Path(__file__).resolve().parents[1]
out=root/'public/assets/paper'
manifest=[]
def save(image,name,source,rect=None):
    target=out/name
    image.save(target,'WEBP',quality=86,method=6)
    manifest.append(dict(file=name,source=source,crop=rect,width=image.width,height=image.height,bytes=target.stat().st_size,sha256=hashlib.sha256(target.read_bytes()).hexdigest()))
for motion in ['idle','pet','win']:
    source=f'concepts-cats/paper/orange-motion-v1/assets/{motion}.webp'
    image=Image.open(root/source).convert('RGBA').resize((864,576),Image.Resampling.LANCZOS)
    save(image,f'orange-{motion}.webp',source)
source='concepts-cats/paper/strategy-v2/07-six-environments.png'
image=Image.open(root/source).convert('RGB')
sheet=Image.new('RGB',(768,512))
# 仅取环境边缘，不带概念稿里的假棋盘、七格架或未拥有的猫。
rects=[(12,12,171,254),(520,12,660,245),(1030,12,1160,246),(12,522,176,778),(520,522,662,764),(1300,520,1521,744)]
for i,rect in enumerate(rects):
    tile=image.crop(rect).resize((256,256),Image.Resampling.LANCZOS)
    sheet.paste(tile,((i%3)*256,(i//3)*256))
save(sheet,'environments.webp',source,rects)
# 主线已开放的两处环境拆成可单独摆放的边景，保留原图比例。
# 不采入概念稿中的猫、纸带、收纳架及文字；空余中心由运行纸底承接。
room_rects=[(10,10,158,270),(421,10,508,211),(422,219,508,414),(248,406,415,444),
            (520,12,622,246),(897,318,1017,444),(881,10,1017,83),(654,398,874,442)]
sheet=Image.new('RGBA',(1024,576),(0,0,0,0))
for i,rect in enumerate(room_rects):
    sheet.paste(image.crop(rect).convert('RGBA'),((i%4)*256,(i//4)*288))
save(sheet,'room-details.webp',source,room_rects)
source='concepts-cats/paper/strategy-v3-expansion/01-eighth-slot-sequence.png'
rect=(1197,745,1480,958)
save(Image.open(root/source).crop(rect),'packed-paper.webp',source,rect)
source='concepts-cats/paper/ui-redesign-v1/02-memorial.png'
image=Image.open(root/source).convert('RGB')
sheet=Image.new('RGB',(640,160))
rects=[(80,1145,256,1266),(306,1132,470,1266),(555,1134,718,1266),(781,1132,967,1266)]
for i,rect in enumerate(rects):
    tile=Image.new('RGB',(160,160),(249,246,236))
    sprite=image.crop(rect);sprite.thumbnail((150,144),Image.Resampling.LANCZOS)
    tile.paste(sprite,((160-sprite.width)//2,(160-sprite.height)//2))
    sheet.paste(tile,(i*160,0))
save(sheet,'keepsakes.webp',source,rects)
source='concepts-cats/paper/strategy-v2/05-progress-and-cats.png'
image=Image.open(root/source).convert('RGB')
# 原稿纸签的左右边缘供运行时三段绘制；中间文字不采样。
sheet=Image.new('RGB',(256,144),(249,238,217))
sheet.paste(image.crop((516,712,742,778)),(0,0))
sheet.paste(image.crop((528,786,725,842)),(0,80))
save(sheet,'paper-labels.webp',source,[(516,712,742,778),(528,786,725,842)])
rect=(1265,160,1646,596)
save(image.crop(rect),'invitation.webp',source,rect)
(root/'artifacts/paper-v1/integration').mkdir(parents=True,exist_ok=True)
(root/'artifacts/paper-v1/integration/asset-reuse.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),'utf-8')
names={'orange-idle.webp':'orangeIdle','orange-pet.webp':'orangePet','orange-win.webp':'orangeWin','environments.webp':'environments','room-details.webp':'roomDetails','packed-paper.webp':'packedPaper','keepsakes.webp':'keepsakes','paper-labels.webp':'paperLabels','invitation.webp':'invitation'}
runtime=root/'assets/paper/manifest.json'
assets=json.loads(runtime.read_text('utf-8'))
assets['version']=3
assets['assets']=[a for a in assets['assets'] if a['name'] not in [*names.values(),'memorialWindow']]+[dict(name=names[a['file']],**a) for a in manifest]
runtime.write_text(json.dumps(assets,ensure_ascii=False,indent=2),'utf-8')
print(json.dumps(dict(bytes=sum(i['bytes'] for i in manifest),decodedBytes=sum(i['width']*i['height']*4 for i in manifest)),indent=2))
