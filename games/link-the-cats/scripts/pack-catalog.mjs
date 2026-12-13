// 在两个构建中共用无损编码。源目录的关卡生成器与历史规则原样保留。
import {readFile} from 'node:fs/promises';
import {basename} from 'node:path';
import assert from 'node:assert/strict';
import {alphabet} from '../src/content/offset-encoding.ts';

function levels(rows,decode){
  return rows.map(([number,label,timeLimitMs,...stages])=>({
    id:String(number),number,chapter:Math.ceil(number/12),label,timeLimitMs,stages:stages.map(t=>t[0]+decode(t.slice(1))),
  }));
}
function pages(values){
  const result={};
  values.forEach((value,i)=>{
    if(value)result[(1+Math.floor(i/3))+'-'+(1+i%3)]=value;
  });
  return result;
}
// 旧交错盘的每层只使用一种半格偏移。首字存行数和两层偏移，层内坐标回到 6×8。
// 高频的 19 种「层号 × 两牌间距」加三层的转义码，共 22×48×8 种，可用两位 92 进制表示。
const gapCodes=[1,2,3,4,5,6,7,8,10,11,12,13,18,48+1,48+5,48+6,48+7,96+1,96+6];
function fold(plan){
  const shifts=[0];
  const slot=code=>Math.floor(code%165/22)*6+Math.floor(code%11/2);
  let packed='';
  for(let i=1;i<plan.length;i+=4){
    const a=alphabet.indexOf(plan[i])*64+alphabet.indexOf(plan[i+1]);
    const b=alphabet.indexOf(plan[i+2])*64+alphabet.indexOf(plan[i+3]);
    const layer=Math.floor(b/165);
    assert.equal(Math.floor((a%512)/165),layer);
    const shift=b%11%2+2*(Math.floor(b%165/11)%2);
    shifts[layer]??=shift;
    assert.equal(shifts[layer],shift);
    const x=slot(a%512),y=slot(b),tag=gapCodes.indexOf(layer*48+y-x);
    const n=((tag<0?gapCodes.length+layer:tag)*48+x)*8+(a>>9);
    packed+=String.fromCharCode(35+Math.floor(n/92),35+n%92);
    if(tag<0)packed+=String.fromCharCode(35+y);
  }
  const height=alphabet.indexOf(plan[0])-4;
  return String.fromCharCode(35+height*16+(shifts[1]??0)*4+(shifts[2]??0))+packed;
}
function unfold(plan,chars,gaps){
  if(!plan)return '';
  const header=plan.charCodeAt(0)-35;
  const shifts=[0,(header>>2)&3,header&3];
  let full=chars[4+(header>>4)];
  for(let i=1;i<plan.length;){
    const n=(plan.charCodeAt(i++)-35)*92+plan.charCodeAt(i++)-35;
    const x=(n>>3)%48,tag=Math.floor(n/384),d=gaps[tag];
    const layer=d?Math.floor(d/48):tag-gaps.length;
    const y=d?x+d%48:plan.charCodeAt(i++)-35;
    const shift=shifts[layer],base=layer*165+(shift&1)+(shift>>1)*11;
    const a=n%8*512+base+Math.floor(x/6)*22+x%6*2;
    const b=base+Math.floor(y/6)*22+y%6*2;
    full+=chars[a>>6]+chars[a%64]+chars[b>>6]+chars[b%64];
  }
  return full;
}

// 开局表常从前一对的终点后一格取相邻的两张。前九个终点各有短码，9 和 10 标记另存起点或两端。
function foldOpening(value){
  const starts=[];
  let packed='';
  for(let i=0;i<value.length;i+=3){
    const x=value.charCodeAt(i)-32,y=value.charCodeAt(i+1)-32,cat=Number(value[i+2]);
    const j=starts.indexOf(x);
    const tag=y!==x+1?10:j>=0&&j<9?j:9;
    packed+=String.fromCharCode(35+tag*8+cat);
    if(tag>=9)packed+=String.fromCharCode(35+x);
    if(tag===10)packed+=String.fromCharCode(35+y);
    starts.unshift(y+1);
  }
  return packed;
}
function opening(s){
  const starts=[];
  let full='';
  for(let i=0;i<s.length;){
    const code=s.charCodeAt(i++)-35,tag=code>>3;
    const x=tag<9?starts[starts.length-1-tag]:s.charCodeAt(i++)-35;
    const y=tag<10?x+1:s.charCodeAt(i++)-35;
    full+=String.fromCharCode(x+32,y+32)+code%8;
    starts.push(y+1);
  }
  return full;
}

// 试点盘和后期微调盘每个位置独立偏移。每对位置共 495² 种，三个 64 进制字符可逆。
function shape(cells){
  const pos=({x,y,z})=>z*165+y*22+x*2;
  let out='';
  for(let i=0;i<cells.length;i+=2){
    const n=pos(cells[i])*495+pos(cells[i+1]);
    out+=String.fromCharCode(35+(n>>12),35+((n>>6)&63),35+(n&63));
  }
  return out;
}
function layout(s){
  const cells=[];
  for(let i=0;i<s.length;i+=3){
    const n=(s.charCodeAt(i)-35)*4096+(s.charCodeAt(i+1)-35)*64+s.charCodeAt(i+2)-35;
    for(const p of [Math.floor(n/495),n%495])cells.push({x:p%11/2,y:Math.floor(p%165/11)/2,z:Math.floor(p/165)});
  }
  return cells;
}
function pilots(values,expand){
  for(const {board} of Object.values(values))board.layout=expand(board.layout);
  return values;
}
function adjustments(values,expand){
  for(const key in values){
    const s=values[key],split=s.indexOf('|');
    values[key]=expand(s.slice(0,split)).map(({x,y,z})=>(x*2).toString(16)+(y*2).toString(16)+z).join(',')+s.slice(split);
  }
  return values;
}

// 旧盘里相邻位置占多数。首字记起点，次字合存常见间距与猫号，远距离再补终点。
function smallPairs(s,cover){
  const gaps=[1,2,3,4,5,6,7,10,12,18];
  let packed='';
  for(let i=0;i<s.length;i+=3){
    const x=cover?alphabet.indexOf(s[i]):s.charCodeAt(i)-32;
    const y=cover?alphabet.indexOf(s[i+1]):s.charCodeAt(i+1)-32;
    const cat=cover?alphabet.indexOf(s[i+2]):Number(s[i+2]);
    const d=gaps.indexOf(y-x);
    packed+=String.fromCharCode(x+35,(d<0?80:d*8)+cat+32);
    if(d<0)packed+=String.fromCharCode(y+35);
  }
  return packed;
}

function largePairs(s,chars){
  const gaps=[1,2,3,4,5,6,7,10,12,18];
  let full='';
  for(let i=0;i<s.length;){
    const x=s.charCodeAt(i++)-35,b=s.charCodeAt(i++)-32;
    const y=b<80?x+gaps[b>>3]:s.charCodeAt(i++)-35;
    full+=chars?chars[x]+chars[y]+chars[b%8]:String.fromCharCode(x+32,y+32)+b%8;
  }
  return full;
}

// 调整花色表只用 0~7 和 '-'，两项按九进制拼成一个可打印字符。
function foldDeal(value){
  const [id,s]=value.split(':'),[level,page]=id.split('-').map(Number);
  let out=String.fromCharCode(35+level,35+page+(s.length%2)*3);
  const digit=c=>c==='-'?8:Number(c);
  for(let j=0;j<s.length;j+=2)out+=String.fromCharCode(35+digit(s[j])*9+digit(s[j+1]??'0'));
  return out;
}
function deals(groups){
  return groups.map(group=>group.map(s=>{
    const tag=s.charCodeAt(1)-36;
    let value=(s.charCodeAt(0)-35)+'-'+(1+tag%3)+':';
    for(let j=2;j<s.length;j++){
      const n=s.charCodeAt(j)-35;
      value+='01234567-'[Math.floor(n/9)]+'01234567-'[n%9];
    }
    return tag>=3?value.slice(0,-1):value;
  }));
}

export const packedCatalog={
  name:'pack-catalog',
  setup(build){
    build.onLoad({filter:/[\\/]content[\\/](campaign-generated|layer-plans|offset-plans|opening-deals|balanced-deals|single-board-pilots|campaign-variety-adjustments)\.ts$/},async({path})=>{
      const file=basename(path),source=await readFile(path,'utf8');
      const flat=file==='campaign-generated.ts',offset=file==='offset-plans.ts';
      const cover=file==='layer-plans.ts',balanced=file==='balanced-deals.ts';
      const pilot=file==='single-board-pilots.ts',variety=file==='campaign-variety-adjustments.ts';
      const open=flat||balanced?'[':'{';
      const start=source.indexOf(open,source.indexOf('=',source.indexOf('export const')));
      const end=source.lastIndexOf(open==='['?']':'}')+1;
      const literal=source.slice(start,end);
      // 两张数字关卡号表由生成器按行输出，需先将数字键和末行逗号转为 JSON。
      const original=JSON.parse(pilot||variety?literal.replace(/^\s*(\d+):/gm,'"$1":').replace(/,\s*}$/,'}'):literal);
      const chars=JSON.stringify(alphabet);
      let expression,restored;
      if(pilot||variety){
        const rows=structuredClone(original);
        for(const key in rows){
          if(pilot)rows[key].board.layout=shape(rows[key].board.layout);
          else{
            const s=rows[key],split=s.indexOf('|');
            const cells=s.slice(0,split).split(',').map(([x,y,z])=>({x:parseInt(x,16)/2,y:parseInt(y,16)/2,z:Number(z)}));
            rows[key]=shape(cells)+s.slice(split);
          }
        }
        const expand=pilot?pilots:adjustments;
        expression='('+expand+')('+JSON.stringify(rows)+','+layout+')';
        restored=expand(rows,layout);
      }else if(balanced){
        const rows=original.map(group=>group.map(foldDeal));
        restored=deals(rows);
        expression='('+deals+')('+JSON.stringify(rows)+')';
      }else if(flat){
        const rows=original.map(({number,label,timeLimitMs,stages})=>
          [number,label,timeLimitMs,...stages.map(s=>s[0]+smallPairs(s.slice(1),false))]);
        restored=levels(rows,largePairs);
        expression='('+levels+')('+JSON.stringify(rows)+','+largePairs+')';
      }else{
        const rows=Array.from({length:216},(_,i)=>{
          const value=original[(1+Math.floor(i/3))+'-'+(1+i%3)]??'';
          return !value?'':offset?fold(value):cover?smallPairs(value,true):foldOpening(value);
        });
        const expand=offset?unfold:cover?largePairs:opening;
        restored=pages(rows.map(v=>expand(v,alphabet,gapCodes)));
        const args=offset?','+chars+','+JSON.stringify(gapCodes):cover?','+chars:'';
        expression='('+pages+')('+JSON.stringify(rows)+'.map(v=>('+expand+')(v'+args+')))';
      }
      // 顺序也属于内容签名，任何不一致直接终止构建。
      assert.equal(JSON.stringify(restored),JSON.stringify(original),file+' 关卡还原失败');
      return {loader:'ts',contents:source.slice(0,start)+expression+source.slice(end)};
    });
  },
};
