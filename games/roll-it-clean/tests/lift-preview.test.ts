import {expect,it} from 'vitest';
import {trayMainLevels} from '../src/content/tray-main';
import {ribbonObstruction,type Level} from '../src/core/game';
import {minimumSevenSlots} from '../scripts/minimum-seven-slots';

it('第 4 关实拍残局里，绿卷收完就抬起，远处两卷不再挡路',()=>{
 const original=trayMainLevels[3];
 const lifted:Level={...original,liftAfterRoll:true};
 const removed=new Set(['m4-2','m4-7','m4-8']);
 const before=ribbonObstruction(original,'m4-9',removed);
 expect(before.path.map(ribbon=>ribbon.id)).toEqual(['m4-10','m4-11']);
 expect(ribbonObstruction(lifted,'m4-9',removed)).toEqual({covered:[],path:[]});
 expect(ribbonObstruction(lifted,'m4-10',removed).covered.map(ribbon=>ribbon.id)).toEqual(['m4-11','m4-12']);
});

it.each([4,81])('第 %i 关两版均有七格解，抬卷版最省四格',level=>{
 const original=trayMainLevels[level-1];
 expect(minimumSevenSlots(original)).toBe(6);
 expect(minimumSevenSlots({...original,liftAfterRoll:true})).toBe(4);
});
