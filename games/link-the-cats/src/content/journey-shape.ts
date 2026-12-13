import type {TilePlacement} from '../core/types.ts';
import {alphabet} from './offset-encoding.ts';

// The three staggered grids contain 48 + 35 + 24 fixed slots in paint order.
const slots:TilePlacement[]=[];
for(let z=0;z<3;z++)for(let y=0;y<8-z;y++)for(let x=0;x<6-z;x++)slots.push({x:x+z/2,y:y+z/2,z});

export function decodeJourneyShape(mask:string){
  return slots.filter((_,i)=>alphabet.indexOf(mask[Math.floor(i/6)])&(1<<(i%6))).map(p=>({...p}));
}

export function packJourneyShape(shape:string){
  const bits=Array<number>(18).fill(0);
  let original='';
  for(const [i,{x,y,z}] of slots.entries()){
    const cell=(x*2).toString(16)+(y*2).toString(16)+z;
    if(shape.slice(original.length,original.length+3)===cell){
      bits[Math.floor(i/6)]|=1<<(i%6);
      original+=cell;
    }
  }
  if(original!==shape)throw Error('Unexpected journey grid order');
  return bits.map(i=>alphabet[i]).join('');
}
