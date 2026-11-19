import type {Level,Ribbon} from '../core/game';

const paper = (id:string,x:number,y:number,length:number,z:number,color:number,axis:Ribbon['axis']='h'):Ribbon =>
 ({id,x,y,length,z,color,axis,width:32,from:'start'});

export const kraftLevel:Level={id:5,ribbons:[
 {...paper('kraft',46,309,268,1,2),kraft:true},
 paper('cover-left',132,242,156,4,0,'v'),
 paper('cover-right',257,242,156,5,0,'v'),
 paper('orange',62,164,236,3,0),
 paper('teal-top',84,221,192,2,2),
 paper('teal-bottom',52,458,76,6,2),
]};
