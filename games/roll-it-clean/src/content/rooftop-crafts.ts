import {trayMainLevels} from './tray-main';

export const rooftopCrafts = [
 {id:'tent',decorId:'decor_c6_4',slot:3,name:'星光纸帐篷',parts:[
  {name:'罩面',level:16,color:3,plan:'先开长纸，给浅色留格'},
  {name:'门帘',level:23,color:4,plan:'先找压在下面的同色卷'},
  {name:'挂星',level:31,color:1,plan:'算好回形针双卷入架的顺序'},
 ]},
 {id:'lamp',decorId:'decor_c6_2',slot:1,name:'月亮纸夜灯',parts:[
  {name:'灯座',level:42,color:5,plan:'两组双卷争同一排架位'},
  {name:'月罩',level:54,color:4,plan:'先给被压的那卷留位'},
  {name:'星芒',level:81,color:1,plan:'盲盒和双卷都要留位置'},
 ]},
] as const;
export type RooftopCraftId=(typeof rooftopCrafts)[number]['id'];
export const rooftopCraft=(id:RooftopCraftId)=>rooftopCrafts.find(craft=>craft.id===id)!;
const originalBoards=rooftopCrafts.map(craft=>craft.parts.map(part=>{
 const source=trayMainLevels[part.level-1];
 const material=source.ribbons[0].color;
 // 互换颜色保留盘面的全部同色关系。
 return {...source,liftAfterRoll:true as const,ribbons:source.ribbons.map(ribbon=>({...ribbon,color:ribbon.color===material?part.color:ribbon.color===part.color?material:ribbon.color}))};
}));

// 开路只看纸面相压以后，给挂星留出一组米白纸，另外三盘各对调两卷。
const workshopColors:Readonly<Partial<Record<string,number>>>={
 'm16-10':4, 'm16-13':2,
 'm31-2':4, 'm31-4':4, 'm31-13':4,
 'm42-7':5, 'm42-13':4,
 'm81-10':3, 'm81-18':1,
};
const boards=originalBoards.map(parts=>parts.map(board=>({...board,ribbons:board.ribbons.map(ribbon=>{
 const color=workshopColors[ribbon.id];
 return color===undefined?ribbon:{...ribbon,color};
})})));

export function rooftopBoard(id:RooftopCraftId,step:number,colorVersion:1|2=2){
 const craftIndex=rooftopCrafts.findIndex(craft=>craft.id===id);
 return (colorVersion===1?originalBoards:boards)[craftIndex][step];
}
