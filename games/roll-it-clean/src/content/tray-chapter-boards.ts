import type {ClipPair,Level} from '../core/game';

type ChapterBoard={clips:readonly ClipPair[];colors?:string};
const chapterBoards:Partial<Record<number,ChapterBoard>>={
 23:{clips:[['m23-6','m23-12']],colors:'103202330004410421'},
 42:{clips:[['m42-4','m42-12'],['m42-9','m42-11']],colors:'542125421422521'},
 56:{clips:[['m56-1','m56-12'],['m56-9','m56-13']]},
 84:{clips:[['m84-2','m84-12'],['m84-4','m84-18']],colors:'301524325454003211'},
 95:{clips:[['m95-2','m95-3'],['m95-6','m95-16']],colors:'135044340331351053000'},
 100:{clips:[['m100-1','m100-19'],['m100-9','m100-16']],colors:'000221041123413302214201'},
};

export function shapeChapterBoard(level:Level):Level{
 const entry=chapterBoards[level.id];
 if(!entry)return level;
 const {clips,colors}=entry;
 return {...level,clips,ribbons:colors?level.ribbons.map((ribbon,i)=>({...ribbon,color:Number(colors[i])})):level.ribbons};
}
