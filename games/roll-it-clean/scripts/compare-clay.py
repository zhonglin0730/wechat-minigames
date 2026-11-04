from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root=Path(__file__).resolve().parents[1]
font=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',25)
sheet=Image.new('RGB',(1120,3080),'#f8eddc');draw=ImageDraw.Draw(sheet)
draw.text((20,12),'已确认效果图',font=font,fill='#633e27')
draw.text((580,12),'真实游戏截图（保留实际关卡）',font=font,fill='#633e27')
for row,(concept,runtime,title) in enumerate([('level','clay-level-10','第 10 关'),('combo','clay-combo','连击 ×10'),('win','clay-win','过关结算')]):
    top=65+row*1005
    draw.text((20,top),title,font=font,fill='#633e27')
    for column,path in enumerate([root/f'concepts-cats/clay/{concept}.png',root/f'artifacts/{runtime}.png']):
        im=Image.open(path).convert('RGB');im.thumbnail((540,950),Image.Resampling.LANCZOS)
        sheet.paste(im,(20+column*560+(540-im.width)//2,top+38))
sheet.save(root/'artifacts/clay-vs-concept.png')
