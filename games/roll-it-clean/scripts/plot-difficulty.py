"""使用标准绘图库导出报告图；不进入运行包。"""
import json
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.font_manager import FontProperties
rows=json.loads(Path('artifacts/level-metrics.json').read_text())['current']
font=FontProperties(fname='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc')
plt.rcParams['axes.unicode_minus']=False
fig,axes=plt.subplots(2,1,figsize=(12,7),sharex=True,layout='constrained')
fig.set_facecolor('#fff5e5')
for ax in axes:
 ax.set_facecolor('#fffaf1');ax.spines[['top','right']].set_visible(False);ax.grid(axis='y',alpha=.2);ax.set_axisbelow(True)
x=[r['level'] for r in rows]
axes[0].bar(x,[r['ribbons'] for r in rows],color=['#dba557' if i<=10 else '#72a499' for i in x],width=.72)
axes[0].set_ylabel('纸带条数',fontproperties=font);axes[0].set_title('20 关条数与预计用时',fontproperties=font,fontsize=18,loc='left')
for r in rows: axes[0].text(r['level'],r['ribbons']+.6,str(r['ribbons']),ha='center',fontsize=9,color='#573e2a')
axes[0].set_ylim(0,40)
axes[1].plot(x,[r['expectedSeconds']/60 for r in rows],color='#b85b43',marker='o',linewidth=2)
for start,end,low,high in [(0.5,2.5,0,1),(2.5,10.5,1,2),(10.5,15.5,2,4),(15.5,20.5,3,5)]:axes[1].fill_between([start,end],low,high,color='#dba557',alpha=.16)
axes[1].set_ylabel('预计用时（分钟）',fontproperties=font);axes[1].set_xlabel('关卡',fontproperties=font);axes[1].set_xticks(x);axes[1].set_xlim(.4,20.6);axes[1].set_ylim(0,5.3)
axes[1].set_title('浅色区为目标时长；折线为假设模型估计，真人时长待实测',fontproperties=font,fontsize=11,loc='left')
fig.savefig('artifacts/difficulty-curve.png',dpi=160)
print('已导出 artifacts/difficulty-curve.png')
